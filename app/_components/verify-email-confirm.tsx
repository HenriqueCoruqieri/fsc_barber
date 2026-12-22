"use client"

import { useState } from "react"
import Link from "next/link"
import {
  CircleAlertIcon,
  CircleCheckIcon,
  Loader2Icon,
  MailCheckIcon,
} from "lucide-react"
import { Alert, AlertDescription } from "./ui/alert"
import { Button } from "./ui/button"
import { Card, CardContent } from "./ui/card"
import InvalidLinkCard from "./invalid-link-card"
import { verifyEmail } from "../_actions/verify-email"
import { focusOnMount } from "../_helpers/focus-on-mount"
import { AUTH_MESSAGES } from "../_constants/auth"

interface VerifyEmailConfirmProps {
  token: string
  valid: boolean
  children: React.ReactNode
}

type VerifyStatus = "idle" | "done" | "invalid"

const VerifyEmailConfirm = ({
  token,
  valid,
  children,
}: VerifyEmailConfirmProps) => {
  const [status, setStatus] = useState<VerifyStatus>("idle")
  const [isPending, setIsPending] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const handleConfirm = async () => {
    if (isPending) return
    setIsPending(true)
    setFormError(null)

    try {
      const result = await verifyEmail(token)

      if ("error" in result) {
        if (result.code === "INVALID_TOKEN") {
          setStatus("invalid")
          return
        }
        setFormError(result.error)
        return
      }

      setStatus("done")
    } catch {
      setFormError(AUTH_MESSAGES.ACTION_FAILED)
    } finally {
      setIsPending(false)
    }
  }

  if (status === "done") {
    return (
      <Card>
        <CardContent className="flex flex-col gap-5 p-5">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
            <CircleCheckIcon className="size-6" aria-hidden />
          </div>
          <div className="flex flex-col gap-2">
            <h1
              ref={focusOnMount}
              tabIndex={-1}
              className="text-xl font-bold outline-none"
            >
              E-mail confirmado!
            </h1>
            <p className="text-muted-foreground text-sm">
              Sua conta está verificada. Agora você já pode fazer reservas.
            </p>
          </div>
          <Button asChild className="h-10 w-full">
            <Link href="/">Voltar para o início</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (status === "invalid") {
    return <InvalidLinkCard autoFocusHeading>{children}</InvalidLinkCard>
  }

  if (!valid) {
    return <InvalidLinkCard>{children}</InvalidLinkCard>
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-5 p-5">
        <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
          <MailCheckIcon className="size-6" aria-hidden />
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="text-xl font-bold">Confirme seu e-mail</h1>
          <p className="text-muted-foreground text-sm">
            Clique no botão abaixo para confirmar o endereço de e-mail da sua
            conta.
          </p>
        </div>

        {formError && (
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}

        <Button
          type="button"
          className="h-10 w-full"
          disabled={isPending}
          onClick={handleConfirm}
        >
          {isPending && <Loader2Icon className="animate-spin" aria-hidden />}
          {isPending
            ? "Confirmando..."
            : formError
              ? "Tentar novamente"
              : "Confirmar e-mail"}
        </Button>
      </CardContent>
    </Card>
  )
}

export default VerifyEmailConfirm
