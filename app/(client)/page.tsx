import Header from "../_components/header"
import AuthErrorAlert from "../_components/auth-error-alert"
import EmailVerificationAlert from "../_components/email-verification-alert"
import { getEmailVerificationRequired } from "../_data/get-email-verification-status"
import { Button } from "../_components/ui/button"
import Image from "next/image"
import { db } from "../_lib/prisma"
import BarbershopItem from "../_components/barbershop-item"
import { quickSearchOptions } from "../_constants/search"
import BookingItem from "../_components/booking-item"
import Search from "../_components/search"
import SearchResultsStatus from "../_components/search-results-status"
import BarbershopSearchResults from "../_components/barbershop-search-results"
import { searchBarbershops } from "../_data/search-barbershops"
import Link from "next/link"
import { getSession } from "../_data/get-session"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { getConfirmedBookings } from "../_data/get-confirmed-bookings"
import { getPanelAccess } from "../_data/get-panel-access"
import { redirect } from "next/navigation"
import { PANEL_HOME_PATH } from "../_constants/panel"

interface HomeProps {
  searchParams: Promise<{
    authError?: string | string[]
    title?: string | string[]
  }>
}

const normalizeParam = (value?: string | string[]) =>
  (Array.isArray(value) ? value[0] : value)?.trim() ?? ""

const Home = async ({ searchParams }: HomeProps) => {
  const { authError: rawAuthError, title: rawTitle } = await searchParams
  const authError = Array.isArray(rawAuthError) ? rawAuthError[0] : rawAuthError
  const title = normalizeParam(rawTitle)
  const panelAccess = await getPanelAccess()
  if (panelAccess.status === "ok") redirect(PANEL_HOME_PATH)
  const session = await getSession()
  const emailVerificationRequired = await getEmailVerificationRequired()
  const searchResults = title ? await searchBarbershops({ title }) : []
  const barbershops = title ? [] : await db.barbershop.findMany({})
  //TODO: Criar uma lógica para as avaliações das barbearias
  const popularBarbershops = title
    ? []
    : await db.barbershop.findMany({
        orderBy: {
          name: "desc",
        },
      })

  const confirmedBookings = title ? [] : await getConfirmedBookings()

  return (
    <div>
      {/* HEADER */}
      <Header />
      <div className="p-4">
        <AuthErrorAlert code={authError} />
        <EmailVerificationAlert required={emailVerificationRequired} />

        <h2 className="text-xl font-bold">
          Olá, {session?.user ? session.user.name : "bem vindo!"}
        </h2>

        <span className="capitalize">
          {format(new Date(), "eeee, dd", { locale: ptBR })}
        </span>

        <span> de {format(new Date(), "MMMM", { locale: ptBR })}</span>

        <div className="mt-6">
          <Search defaultValue={title} liveSearchPath="/" />
          <SearchResultsStatus count={title ? searchResults.length : null} />
        </div>

        {title && (
          <BarbershopSearchResults barbershops={searchResults} label={title} />
        )}

        {!title && (
          <>
            {/* BUSCA RÁPIDA */}
            <div className="mt-6 flex gap-3 overflow-x-scroll [&::-webkit-scrollbar]:hidden">
              {quickSearchOptions.map((option) => (
                <Button
                  className="gap-2"
                  variant="secondary"
                  key={option.title}
                >
                  <Link href={`/barbershops?service=${option.title}`}>
                    <Image
                      src={option.imageUrl}
                      width={16}
                      height={16}
                      alt={option.title}
                    />
                  </Link>
                  {option.title}
                </Button>
              ))}
            </div>

            {/* BANNER */}
            <div className="relative mt-6 h-[150px] w-full">
              <Image
                alt="Agende nos melhores com FSC Barber"
                src="/banner-01.png"
                fill
                className="rounded-xl object-cover p-2"
              />
            </div>

            {/* AGENDAMENTOS */}
            {confirmedBookings.length > 0 && (
              <>
                <h2 className="mt-6 mb-3 text-xs font-bold text-gray-400 uppercase">
                  Agendamentos
                </h2>

                <div className="flex flex-nowrap gap-3 overflow-x-auto [&::-webkit-scrollbar]:hidden">
                  {confirmedBookings.map((booking) => (
                    <div
                      key={JSON.parse(JSON.stringify(booking.id))}
                      className="w-[75%] flex-none"
                    >
                      <BookingItem
                        booking={JSON.parse(JSON.stringify(booking))}
                      />
                    </div>
                  ))}
                </div>
              </>
            )}

            <h2 className="mt-6 mb-3 text-xs font-bold text-gray-400 uppercase">
              Recomendados
            </h2>

            <div className="flex gap-4 overflow-auto [&::-webkit-scrollbar]:hidden">
              {barbershops.map((barbershop) => (
                <BarbershopItem key={barbershop.id} barbershop={barbershop} />
              ))}
            </div>

            <h2 className="mt-6 mb-3 text-xs font-bold text-gray-400 uppercase">
              Populares
            </h2>

            <div className="flex gap-4 overflow-auto [&::-webkit-scrollbar]:hidden">
              {popularBarbershops.map((barbershop) => (
                <BarbershopItem key={barbershop.id} barbershop={barbershop} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default Home
