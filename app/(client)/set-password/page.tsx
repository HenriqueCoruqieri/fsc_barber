import type { Metadata } from "next"
import Link from "next/link"
import Header from "../../_components/header"
import SetPasswordForm from "../../_components/set-password-form"
import { Button } from "../../_components/ui/button"
import { getSetupInvite } from "../../_data/get-setup-invite"

export const metadata: Metadata = {
  title: "Definir senha",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
}

interface SetPasswordPageProps {
  searchParams: Promise<{ token?: string | string[] }>
}

const SetPasswordPage = async ({ searchParams }: SetPasswordPageProps) => {
  const { token: rawToken } = await searchParams
  const token = Array.isArray(rawToken) ? rawToken[0] : rawToken
  const invite = await getSetupInvite(token)

  return (
    <div>
      <Header />
      <main className="mx-auto w-full max-w-md px-5 py-8 md:py-16">
        <SetPasswordForm
          token={token ?? ""}
          email={invite?.email ?? ""}
          barbershopName={invite?.barbershopName ?? null}
          valid={invite !== null}
        >
          <p className="text-muted-foreground text-sm">
            Peça ao administrador da barbearia para reenviar o convite.
          </p>
          <Button asChild variant="ghost" className="h-10 w-full">
            <Link href="/">Voltar para o início</Link>
          </Button>
        </SetPasswordForm>
      </main>
    </div>
  )
}

export default SetPasswordPage
