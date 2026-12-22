"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { signIn } from "next-auth/react"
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
import { Input } from "./ui/input"
import { Label } from "./ui/label"
import InvalidLinkCard from "./invalid-link-card"
import PasswordInput from "./password-input"
import SignInDialog from "./sign-in-dialog"
import { setInitialPassword } from "../_actions/set-initial-password"
import { AUTH_MESSAGES } from "../_constants/auth"
import { focusOnMount } from "../_helpers/focus-on-mount"
import {
  setInitialPasswordSchema,
  type SetInitialPasswordInput,
} from "../_lib/auth-schemas"

interface SetPasswordFormProps {
  token: string
  email: string
  barbershopName: string | null
  valid: boolean
  children: React.ReactNode
}

type SetPasswordStatus = "form" | "done" | "invalid"

const SetPasswordForm = ({
  token,
  email,
  barbershopName,
  valid,
  children,
}: SetPasswordFormProps) => {
  const router = useRouter()
  const [status, setStatus] = useState<SetPasswordStatus>("form")
  const [formError, setFormError] = useState<string | null>(null)
  const [signInOpen, setSignInOpen] = useState(false)
  const [isRedirecting, setIsRedirecting] = useState(false)

  const form = useForm<SetInitialPasswordInput>({
    resolver: zodResolver(setInitialPasswordSchema),
    defaultValues: { token, password: "", confirmPassword: "" },
    mode: "onSubmit",
    reValidateMode: "onChange",
  })

  const isBusy = form.formState.isSubmitting || isRedirecting

  const handleSubmit = async (values: SetInitialPasswordInput) => {
    setFormError(null)

    try {
      const result = await setInitialPassword(values)

      if ("error" in result) {
        if (result.code === "INVALID_TOKEN") {
          setStatus("invalid")
          return
        }
        setFormError(result.error)
        return
      }

      try {
        const login = await signIn("credentials", {
          email,
          password: values.password,
          redirect: false,
        })
        if (login?.ok && !login.error) {
          setIsRedirecting(true)
          router.replace("/post-login?next=/")
          return
        }
      } catch {}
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
              Senha definida
            </h1>
            <Alert className="border-primary/50 [&>svg]:text-primary">
              <CircleCheckIcon />
              <AlertDescription>
                {AUTH_MESSAGES.SETUP_PASSWORD_DONE}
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
          <h1 className="text-xl font-bold">Defina sua senha</h1>
          <p className="text-muted-foreground text-sm break-words">
            {barbershopName ? (
              <>
                Você foi convidado para a equipe da{" "}
                <span className="text-foreground font-medium">
                  {barbershopName}
                </span>
                .
              </>
            ) : (
              "Você foi convidado para a equipe. Crie uma senha para acessar sua conta."
            )}
          </p>
        </div>

        <Form {...form}>
          <form
            noValidate
            onSubmit={form.handleSubmit(handleSubmit)}
            className="flex flex-col gap-4"
          >
            <fieldset disabled={isBusy} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="set-password-email">E-mail</Label>
                <Input
                  id="set-password-email"
                  type="email"
                  readOnly
                  value={email}
                  autoComplete="username"
                  className="bg-muted h-10 text-base md:text-sm"
                />
              </div>

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Senha</FormLabel>
                    <FormControl>
                      <PasswordInput
                        {...field}
                        autoComplete="new-password"
                        placeholder="Crie uma senha"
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
                    <FormLabel>Confirmar senha</FormLabel>
                    <FormControl>
                      <PasswordInput
                        {...field}
                        autoComplete="new-password"
                        placeholder="Repita a senha"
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

            <Button type="submit" className="h-10 w-full" disabled={isBusy}>
              {isBusy && <Loader2Icon className="animate-spin" aria-hidden />}
              {isBusy ? "Definindo..." : "Definir senha"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}

export default SetPasswordForm
