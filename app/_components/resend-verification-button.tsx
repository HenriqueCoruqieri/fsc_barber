"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Loader2Icon, MailIcon } from "lucide-react"
import { Button } from "./ui/button"
import { cn } from "../_lib/utils"
import { resendVerificationEmail } from "../_actions/resend-verification-email"
import { AUTH_MESSAGES } from "../_constants/auth"

interface ResendVerificationButtonProps {
  className?: string
  variant?: "default" | "outline"
  size?: "default" | "sm"
  onAlreadyVerified?: () => void
}

const ResendVerificationButton = ({
  className,
  variant = "outline",
  size = "sm",
  onAlreadyVerified,
}: ResendVerificationButtonProps) => {
  const router = useRouter()
  const [isSending, setIsSending] = useState(false)

  const handleClick = async () => {
    if (isSending) return
    setIsSending(true)

    try {
      const result = await resendVerificationEmail()

      if ("error" in result) {
        toast.error(result.error)
        return
      }

      toast.success(result.message)
      if (result.message === AUTH_MESSAGES.EMAIL_ALREADY_VERIFIED) {
        router.refresh()
        onAlreadyVerified?.()
      }
    } catch {
      toast.error(AUTH_MESSAGES.ACTION_FAILED)
    } finally {
      setIsSending(false)
    }
  }

  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      aria-disabled={isSending}
      onClick={handleClick}
      className={cn(
        "aria-disabled:pointer-events-none aria-disabled:opacity-50",
        className,
      )}
    >
      {isSending ? (
        <Loader2Icon className="animate-spin" aria-hidden />
      ) : (
        <MailIcon aria-hidden />
      )}
      {isSending ? "Enviando..." : "Reenviar e-mail"}
    </Button>
  )
}

export default ResendVerificationButton
