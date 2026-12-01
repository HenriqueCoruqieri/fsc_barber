import { MailWarningIcon } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "./ui/alert"
import ResendVerificationButton from "./resend-verification-button"
import { AUTH_MESSAGES } from "../_constants/auth"

interface EmailVerificationAlertProps {
  required: boolean
}

const EmailVerificationAlert = ({ required }: EmailVerificationAlertProps) => {
  if (!required) return null

  return (
    <Alert className="border-primary/50 [&>svg]:text-primary mb-4">
      <MailWarningIcon />
      <AlertTitle>{AUTH_MESSAGES.EMAIL_NOT_VERIFIED}</AlertTitle>
      <AlertDescription>
        Enviamos um link de confirmação para seu e-mail. Não encontrou? Peça um
        novo.
        <div className="mt-3">
          <ResendVerificationButton />
        </div>
      </AlertDescription>
    </Alert>
  )
}

export default EmailVerificationAlert
