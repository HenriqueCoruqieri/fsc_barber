"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { LockKeyholeIcon } from "lucide-react"
import { Card, CardContent } from "./ui/card"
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

const SetPasswordForm = ({
  token,
  email,
  barbershopName,
  valid,
  children,
}: SetPasswordFormProps) => {
  const form = useForm<SetInitialPasswordInput>({
    resolver: zodResolver(setInitialPasswordSchema),
    defaultValues: { token, password: "", confirmPassword: "" },
    mode: "onSubmit",
    reValidateMode: "onChange",
  })

  if (!valid) {
    return <InvalidLinkCard>{children}</InvalidLinkCard>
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
            onSubmit={form.handleSubmit(() => undefined)}
            className="flex flex-col gap-4"
          >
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
                    De 8 a 72 caracteres, com pelo menos uma letra e um número.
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
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}

export default SetPasswordForm
