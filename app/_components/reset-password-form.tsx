"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  CircleAlertIcon,
  CircleCheckIcon,
  Loader2Icon,
  LockKeyholeIcon,
} from "lucide-react"
import { Alert, AlertDescription } from "./ui/alert"
import { Button } from "./ui/button"
import { Card, CardContent } from "./ui/card"
import { Dialog, DialogContent } from "./ui/dialog"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "./ui/form"
import InvalidLinkCard from "./invalid-link-card"
import PasswordInput from "./password-input"
import SignInDialog from "./sign-in-dialog"
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from "../_lib/auth-schemas"
import { resetPassword } from "../_actions/reset-password"
import { focusOnMount } from "../_helpers/focus-on-mount"
import { AUTH_MESSAGES } from "../_constants/auth"

interface ResetPasswordFormProps {
  token: string
  valid: boolean
  children: React.ReactNode
}

type ResetStatus = "form" | "done" | "invalid"

const ResetPasswordForm = ({
  token,
  valid,
  children,
}: ResetPasswordFormProps) => {
  const router = useRouter()
  const [status, setStatus] = useState<ResetStatus>("form")
  const [formError, setFormError] = useState<string | null>(null)
  const [signInOpen, setSignInOpen] = useState(false)

  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token, password: "", confirmPassword: "" },
    mode: "onSubmit",
    reValidateMode: "onChange",
  })

  const { isSubmitting } = form.formState

  const handleSubmit = async (values: ResetPasswordInput) => {
    setFormError(null)

    try {
      const result = await resetPassword(values)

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
    }
  }

  const handleSignInSuccess = () => {
    setSignInOpen(false)
    router.push("/")
  }

  if (status === "invalid") {
    return <InvalidLinkCard autoFocusHeading>{children}</InvalidLinkCard>
  }

  if (!valid && status !== "done") {
    return <InvalidLinkCard>{children}</InvalidLinkCard>
  }

  if (status === "done") {
    return (
      <>
        <Card>
          <CardContent className="flex flex-col gap-5 p-5">
            <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
              <CircleCheckIcon className="size-6" aria-hidden />
            </div>
            <h1
              ref={focusOnMount}
              tabIndex={-1}
              className="text-xl font-bold outline-none"
            >
              Senha redefinida
            </h1>
            <Alert className="border-primary/50 [&>svg]:text-primary">
              <CircleCheckIcon />
              <AlertDescription>
                {AUTH_MESSAGES.PASSWORD_RESET_DONE}
              </AlertDescription>
            </Alert>
            <div className="flex flex-col gap-2">
              <Button
                type="button"
                className="h-10 w-full"
                onClick={() => setSignInOpen(true)}
              >
                Fazer login
              </Button>
              <Button asChild variant="ghost" className="h-10 w-full">
                <Link href="/">Voltar para o início</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Dialog open={signInOpen} onOpenChange={setSignInOpen}>
          <DialogContent className="max-h-[90dvh] w-[90%] overflow-y-auto">
            <SignInDialog
              onSuccess={handleSignInSuccess}
              onNavigate={() => setSignInOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </>
    )
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-5 p-5">
        <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
          <LockKeyholeIcon className="size-6" aria-hidden />
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="text-xl font-bold">Redefinir senha</h1>
          <p className="text-muted-foreground text-sm">
            Crie uma nova senha para sua conta.
          </p>
        </div>

        <Form {...form}>
          <form
            noValidate
            onSubmit={form.handleSubmit(handleSubmit)}
            className="flex flex-col gap-4"
          >
            <fieldset disabled={isSubmitting} className="flex flex-col gap-4">
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nova senha</FormLabel>
                    <FormControl>
                      <PasswordInput
                        {...field}
                        autoComplete="new-password"
                        placeholder="Crie uma nova senha"
                        className="h-10 text-base md:text-sm"
                        onChange={(event) => {
                          field.onChange(event)
                          if (form.formState.touchedFields.confirmPassword) {
                            void form.trigger("confirmPassword")
                          }
                        }}
                      />
                    </FormControl>
                    <FormDescription className="text-xs">
                      De 8 a 72 caracteres, com pelo menos uma letra e um
                      número.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirmar nova senha</FormLabel>
                    <FormControl>
                      <PasswordInput
                        {...field}
                        autoComplete="new-password"
                        placeholder="Repita a nova senha"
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
              {isSubmitting ? "Redefinindo..." : "Redefinir senha"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}

export default ResetPasswordForm
