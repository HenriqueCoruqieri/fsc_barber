import type { Metadata } from "next"
import Link from "next/link"
import Header from "../../_components/header"
import ResetPasswordForm from "../../_components/reset-password-form"
import { Button } from "../../_components/ui/button"
import { getAuthTokenStatus } from "../../_data/get-auth-token-status"
import { AUTH_TOKEN_TYPES } from "../../_constants/auth"

export const metadata: Metadata = {
  title: "Redefinir senha",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
}

interface ResetPasswordPageProps {
  searchParams: Promise<{ token?: string | string[] }>
}

const ResetPasswordPage = async ({ searchParams }: ResetPasswordPageProps) => {
  const { token: rawToken } = await searchParams
  const token = Array.isArray(rawToken) ? rawToken[0] : rawToken
  const status = await getAuthTokenStatus(AUTH_TOKEN_TYPES.RESET, token)

  return (
    <div>
      <Header />
      <main className="mx-auto w-full max-w-md px-5 py-8 md:py-16">
        <ResetPasswordForm token={token ?? ""} valid={status === "valid"}>
          <p className="text-muted-foreground text-sm">
            O link para redefinir a senha não é mais válido. Peça um novo link.
          </p>
          <div className="flex flex-col gap-2">
            <Button asChild className="h-10 w-full">
              <Link href="/forgot-password">Pedir novo link</Link>
            </Button>
            <Button asChild variant="ghost" className="h-10 w-full">
              <Link href="/">Voltar para o início</Link>
            </Button>
          </div>
        </ResetPasswordForm>
      </main>
    </div>
  )
}

export default ResetPasswordPage
