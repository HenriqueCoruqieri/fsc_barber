"use client"

import { useState, type RefObject } from "react"
import { flushSync } from "react-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import DescribedFormControl from "./described-form-control"
import { Button } from "./ui/button"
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
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "./ui/sheet"
import { inviteTeamMember } from "../_actions/invite-team-member"
import {
  PANEL_TEAM_MESSAGES,
  formatPanelTeamInviteSent,
  formatPanelTeamLinked,
} from "../_constants/panel"
import {
  panelTeamInviteSchema,
  type PanelTeamInviteFormInput,
} from "../_lib/panel-team-schemas"

interface PanelTeamInviteFormProps {
  isPending: boolean
  onPendingChange: (pending: boolean) => void
  onDone: (kind: "invited" | "linked") => void
}

const PanelTeamInviteForm = ({
  isPending,
  onPendingChange,
  onDone,
}: PanelTeamInviteFormProps) => {
  const form = useForm<PanelTeamInviteFormInput>({
    resolver: zodResolver(panelTeamInviteSchema),
    mode: "onTouched",
    defaultValues: { name: "", email: "", phone: "" },
  })

  const handleValid = async (values: PanelTeamInviteFormInput) => {
    onPendingChange(true)
    try {
      const result = await inviteTeamMember(values)
      if (!result.ok) {
        if (
          result.code === "ALREADY_MEMBER" ||
          result.code === "OTHER_BARBERSHOP"
        ) {
          flushSync(() => onPendingChange(false))
          form.setError(
            "email",
            { type: "server", message: PANEL_TEAM_MESSAGES[result.code] },
            { shouldFocus: true },
          )
          return
        }
        toast.error(PANEL_TEAM_MESSAGES[result.code])
        return
      }
      if (result.kind === "linked") {
        toast.success(formatPanelTeamLinked(result.name))
      } else if (result.emailSent) {
        toast.success(formatPanelTeamInviteSent(values.email))
      } else {
        toast.warning(PANEL_TEAM_MESSAGES.INVITE_NO_EMAIL)
      }
      onDone(result.kind)
    } catch (error) {
      console.error(error)
      toast.error(PANEL_TEAM_MESSAGES.UNKNOWN)
    } finally {
      onPendingChange(false)
    }
  }

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(handleValid)}
        aria-busy={isPending}
        className="flex min-h-0 flex-1 flex-col"
      >
        <SheetHeader className="shrink-0 border-b p-4">
          <SheetTitle className="text-lg font-semibold">
            Convidar barbeiro
          </SheetTitle>
          <SheetDescription className="text-[13px]">
            Se a pessoa já tem conta no app, ela entra na equipe na hora. Senão,
            recebe um link para criar a senha (válido por 5 dias).
          </SheetDescription>
        </SheetHeader>
        <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <fieldset
            disabled={isPending}
            className="m-0 flex min-w-0 flex-col gap-5 border-0 p-4"
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="gap-2">
                  <FormLabel className="text-sm font-medium">Nome</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      autoFocus
                      autoComplete="off"
                      placeholder="Ex.: Rafael Souza"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem className="gap-2">
                  <FormLabel className="text-sm font-medium">E-mail</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="email"
                      inputMode="email"
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="nome@email.com"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem className="gap-2">
                  <FormLabel className="text-sm font-medium">
                    Telefone
                  </FormLabel>
                  <DescribedFormControl hintId="team-invite-phone-hint">
                    <Input
                      {...field}
                      inputMode="tel"
                      autoComplete="off"
                      placeholder="(11) 98877-1020"
                    />
                  </DescribedFormControl>
                  <p
                    id="team-invite-phone-hint"
                    className="text-muted-foreground text-xs"
                  >
                    Com DDD. Serve de contato do barbeiro na equipe.
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />
          </fieldset>
        </div>
        <SheetFooter className="mt-0 shrink-0 border-t p-4">
          <div className="grid grid-cols-2 gap-2">
            <SheetClose asChild>
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                className="h-10"
              >
                Cancelar
              </Button>
            </SheetClose>
            <Button type="submit" className="h-10" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2Icon className="animate-spin" aria-hidden="true" />
                  Enviando...
                </>
              ) : (
                "Enviar convite"
              )}
            </Button>
          </div>
        </SheetFooter>
      </form>
    </Form>
  )
}

interface PanelTeamInviteSheetProps {
  open: boolean
  openerRef: RefObject<HTMLElement | null>
  onOpenChange: (open: boolean) => void
  onInvited?: (kind: "invited" | "linked") => void
}

const PanelTeamInviteSheet = ({
  open,
  openerRef,
  onOpenChange,
  onInvited,
}: PanelTeamInviteSheetProps) => {
  const [isPending, setIsPending] = useState(false)

  const handleDone = (kind: "invited" | "linked") => {
    onOpenChange(false)
    onInvited?.(kind)
  }

  const handleOpenChange = (next: boolean) => {
    if (isPending) return
    onOpenChange(next)
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        onCloseAutoFocus={(event) => {
          const opener = openerRef.current
          if (opener?.isConnected) {
            event.preventDefault()
            opener.focus()
          }
        }}
        className="mx-auto max-h-[92dvh] w-full max-w-md gap-0 rounded-t-2xl p-0"
      >
        <PanelTeamInviteForm
          isPending={isPending}
          onPendingChange={setIsPending}
          onDone={handleDone}
        />
      </SheetContent>
    </Sheet>
  )
}

export default PanelTeamInviteSheet
