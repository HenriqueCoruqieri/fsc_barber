import PhoneItem from "@/app/_components/phone-item"
import ServiceItem from "@/app/_components/service-item"
import MenuSheet from "@/app/_components/menu-sheet"
import { Button } from "@/app/_components/ui/button"
import { getBarbershopClosedDays } from "@/app/_data/get-barbershop-closed-days"
import { getBarbershopOpenWeekdays } from "@/app/_data/get-barbershop-open-weekdays"
import { getEmailVerificationRequired } from "@/app/_data/get-email-verification-status"
import { db } from "@/app/_lib/prisma"
import { ChevronLeftIcon, MapPinIcon, StarIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"

interface BarbershopPageProps {
  params: Promise<{
    id: string
  }>
}

const BarbershopPage = async ({ params }: BarbershopPageProps) => {
  const { id } = await params

  const barbershop = await db.barbershop.findUnique({
    where: {
      id,
    },
    include: {
      services: { where: { active: true }, orderBy: { name: "asc" } },
    },
  })

  if (!barbershop) {
    notFound()
  }

  const openWeekdaysPromise = getBarbershopOpenWeekdays(barbershop.id)
  const [emailVerificationRequired, openWeekdays, closedDays] =
    await Promise.all([
      getEmailVerificationRequired(),
      openWeekdaysPromise,
      openWeekdaysPromise.then((weekdays) =>
        getBarbershopClosedDays(
          barbershop.id,
          barbershop.bookingWindowDays,
          weekdays,
        ),
      ),
    ])

  return (
    <div>
      <div className="relative h-62.5 w-full">
        <Image
          alt={barbershop.name}
          src={barbershop.imageUrl}
          fill
          className="object-cover"
        />

        <Button
          size="icon"
          variant="secondary"
          className="absolute top-4 left-4"
          asChild
        >
          <Link href="/">
            <ChevronLeftIcon />
          </Link>
        </Button>

        <MenuSheet variant="secondary" className="absolute top-4 right-4" />
      </div>

      <div className="border-b border-solid p-5">
        <h1 className="mb-3 text-xl font-bold">{barbershop.name}</h1>

        <div className="mb-2 flex items-center gap-2">
          <MapPinIcon className="text-primary" size={18} />
          <p className="text-sm">{barbershop.address}</p>
        </div>

        <div className="flex items-center gap-2">
          <StarIcon className="fill-primary text-primary" size={18} />
          <p className="text-sm">5,0 (700 avaliações)</p>
        </div>
      </div>

      <div className="space-y-3 border-b border-solid p-5">
        <h2 className="text-sm font-bold text-gray-400 uppercase">Sobre nós</h2>
        <p className="text-justify text-sm">{barbershop.description}</p>
      </div>

      <div className="p-5">
        <h2 className="mb-3 text-xs font-bold text-gray-400 uppercase">
          Serviços
        </h2>
        <div className="space-y-3 border-b border-solid p-5">
          {barbershop.services.map((service) => (
            <ServiceItem
              key={service.id}
              emailVerificationRequired={emailVerificationRequired}
              openWeekdays={openWeekdays}
              closedDays={closedDays}
              bookingWindowDays={barbershop.bookingWindowDays}
              barbershop={{ name: barbershop.name }}
              service={{
                id: service.id,
                name: service.name,
                description: service.description,
                imageUrl: service.imageUrl,
                barbershopId: service.barbershopId,
                price: service.price.toNumber(),
                durationMinutes: service.durationMinutes,
              }}
            />
          ))}
        </div>
      </div>

      <div className="space-y-3 p-5">
        {barbershop.phones.map((phone, index) => (
          <PhoneItem key={`${phone}-${index}`} phone={phone} />
        ))}
      </div>
    </div>
  )
}

export default BarbershopPage
