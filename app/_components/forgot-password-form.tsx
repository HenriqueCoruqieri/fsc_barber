"use client"

import { useState } from "react"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  CircleAlertIcon,
  CircleCheckIcon,
  KeyRoundIcon,
  Loader2Icon,
} from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "./ui/alert"
import { Button } from "./ui/button"
import { Card, CardContent } from "./ui/card"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "./ui/form"
import { Input } from "./ui/input"
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "../_lib/auth-schemas"
import { requestPasswordReset } from "../_actions/request-password-reset"
import { focusOnMount } from "../_helpers/focus-on-mount"
import { AUTH_MESSAGES } from "../_constants/auth"

const ForgotPasswordForm = () => {
  const [message, setMessage] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
    mode: "onSubmit",
    reValidateMode: "onChange",
  })

  const { isSubmitting } = form.formState

  const handleSubmit = async (values: ForgotPasswordInput) => {
    setFormError(null)

    try {
      const result = await requestPasswordReset(values)

      if ("error" in result) {
        setFormError(result.error)
        return
      }

      setMessage(result.message)
    } catch {
      setFormError(AUTH_MESSAGES.ACTION_FAILED)
    }
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-5 p-5">
        <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
          <KeyRoundIcon className="size-6" aria-hidden />
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="text-xl font-bold">Esqueceu sua senha?</h1>
          <p className="text-muted-foreground text-sm">
            Informe o e-mail da sua conta. Se ele estiver cadastrado, enviaremos
            um link para redefinir a senha.
          </p>
        </div>

        {message ? (
          <div
            ref={focusOnMount}
            tabIndex={-1}
            className="flex flex-col gap-4 outline-none"
          >
            <Alert className="border-primary/50 [&>svg]:text-primary">
              <CircleCheckIcon />
              <AlertTitle>Verifique seu e-mail</AlertTitle>
              <AlertDescription>{message}</AlertDescription>
            </Alert>
            <Button asChild variant="outline" className="h-10 w-full">
              <Link href="/">Voltar para o início</Link>
            </Button>
            <p className="text-muted-foreground text-xs">
              Não recebeu? Confira a caixa de spam ou tente novamente em alguns
              minutos.
            </p>
          </div>
        ) : (
          <Form {...form}>
            <form
              noValidate
              onSubmit={form.handleSubmit(handleSubmit)}
              className="flex flex-col gap-4"
            >
              <fieldset disabled={isSubmitting} className="flex flex-col gap-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>E-mail</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="email"
                          autoComplete="email"
                          inputMode="email"
                          autoCapitalize="none"
                          spellCheck={false}
                          placeholder="seu@email.com"
                          className="h-10 text-base md:text-sm"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </fieldset>

              {formError && (
                <Alert variant="destructive">
                  <CircleAlertIcon />
                  <AlertDescription>{formError}</AlertDescription>
                </Alert>
              )}

              <Button
                type="submit"
                className="h-10 w-full"
                disabled={isSubmitting}
              >
                {isSubmitting && (
                  <Loader2Icon className="animate-spin" aria-hidden />
                )}
                {isSubmitting ? "Enviando..." : "Enviar link"}
              </Button>
              <Button asChild variant="ghost" className="h-10 w-full">
                <Link href="/">Voltar para o início</Link>
              </Button>
            </form>
          </Form>
        )}
      </CardContent>
    </Card>
  )
}

export default ForgotPasswordForm
