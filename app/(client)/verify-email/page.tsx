import type { Metadata } from "next"
import Link from "next/link"
import Header from "../../_components/header"
import ResendVerificationButton from "../../_components/resend-verification-button"
import VerifyEmailConfirm from "../../_components/verify-email-confirm"
import { Button } from "../../_components/ui/button"
import { getAuthTokenStatus } from "../../_data/get-auth-token-status"
import { getEmailVerificationState } from "../../_data/get-email-verification-status"
import { AUTH_MESSAGES, AUTH_TOKEN_TYPES } from "../../_constants/auth"

export const metadata: Metadata = {
  title: "Confirmar e-mail",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
}

interface VerifyEmailPageProps {
  searchParams: Promise<{ token?: string | string[] }>
}

interface BackHomeButtonProps {
  primary?: boolean
}

const BackHomeButton = ({ primary }: BackHomeButtonProps) => (
  <Button
    asChild
    variant={primary ? "default" : "ghost"}
    className="h-10 w-full"
  >
    <Link href="/">Voltar para o início</Link>
  </Button>
)

const VerifyEmailPage = async ({ searchParams }: VerifyEmailPageProps) => {
  const { token: rawToken } = await searchParams
  const token = Array.isArray(rawToken) ? rawToken[0] : rawToken
  const status = await getAuthTokenStatus(AUTH_TOKEN_TYPES.VERIFY, token)
  const state =
    status === "valid" ? "anonymous" : await getEmailVerificationState()

  return (
    <div>
      <Header />
      <main className="mx-auto w-full max-w-md px-5 py-8 md:py-16">
        <VerifyEmailConfirm token={token ?? ""} valid={status === "valid"}>
          <p className="text-muted-foreground text-sm">
            Este link de confirmação não é mais válido. Ele pode ter expirado ou
            já ter sido usado.
          </p>
          {status === "valid" ? (
            <>
              <p className="text-muted-foreground text-sm">
                Se você estiver logado, peça um novo link pelo aviso na página
                inicial.
              </p>
              <BackHomeButton primary />
            </>
          ) : state === "required" ? (
            <>
              <p className="text-muted-foreground text-sm">
                Você pode pedir um novo link:
              </p>
              <div className="flex flex-col gap-2">
                <ResendVerificationButton
                  variant="default"
                  size="default"
                  className="h-10 w-full"
                />
                <BackHomeButton />
              </div>
            </>
          ) : state === "verified" ? (
            <>
              <p className="text-muted-foreground text-sm">
                {AUTH_MESSAGES.EMAIL_ALREADY_VERIFIED}
              </p>
              <BackHomeButton primary />
            </>
          ) : (
            <>
              <p className="text-muted-foreground text-sm">
                Entre na sua conta para pedir um novo link de confirmação.
              </p>
              <BackHomeButton primary />
            </>
          )}
        </VerifyEmailConfirm>
      </main>
    </div>
  )
}

export default VerifyEmailPage
