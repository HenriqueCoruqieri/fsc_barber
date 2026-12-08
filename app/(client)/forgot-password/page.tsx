import type { Metadata } from "next"
import Header from "../../_components/header"
import ForgotPasswordForm from "../../_components/forgot-password-form"

export const metadata: Metadata = { title: "Esqueci minha senha" }

const ForgotPasswordPage = () => {
  return (
    <div>
      <Header />
      <main className="mx-auto w-full max-w-md px-5 py-8 md:py-16">
        <ForgotPasswordForm />
      </main>
    </div>
  )
}

export default ForgotPasswordPage
