"use client"

import { useState, type RefObject } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "./ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "./ui/form"
import { Input } from "./ui/input"
import { updateTeamMemberPhone } from "../_actions/update-team-member-phone"
import { PANEL_TEAM_MESSAGES } from "../_constants/panel"
import type { PanelTeamMember } from "../_lib/panel-team"
import {
  panelTeamPhoneSchema,
  type PanelTeamPhoneFormInput,
} from "../_lib/panel-team-schemas"

interface PanelTeamPhoneFormProps {
  member: PanelTeamMember
  isPending: boolean
  onPendingChange: (pending: boolean) => void
  onClose: () => void
}

const PanelTeamPhoneForm = ({
  member,
  isPending,
  onPendingChange,
  onClose,
}: PanelTeamPhoneFormProps) => {
  const router = useRouter()
  const form = useForm<PanelTeamPhoneFormInput>({
    resolver: zodResolver(panelTeamPhoneSchema),
    mode: "onTouched",
    defaultValues: { phone: member.phoneInput },
  })

  const handleValid = async (values: PanelTeamPhoneFormInput) => {
    onPendingChange(true)
    try {
      const result = await updateTeamMemberPhone(member.id, values)
      if (result.ok) {
        toast.success(PANEL_TEAM_MESSAGES.PHONE_UPDATED)
        onClose()
        return
      }
      toast.error(PANEL_TEAM_MESSAGES[result.code])
      if (result.code === "NOT_FOUND") {
        onClose()
        router.refresh()
      }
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
        className="flex flex-col gap-4"
      >
        <DialogHeader>
          <DialogTitle>Editar telefone</DialogTitle>
          <DialogDescription>
            Telefone de {member.name} na equipe.
          </DialogDescription>
        </DialogHeader>
        <fieldset
          disabled={isPending}
          className="m-0 flex min-w-0 flex-col border-0 p-0"
        >
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem className="gap-2">
                <FormLabel className="text-sm font-medium">Telefone</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    autoFocus
                    inputMode="tel"
                    autoComplete="off"
                    placeholder="(11) 98877-1020"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </fieldset>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={isPending}>
              Cancelar
            </Button>
          </DialogClose>
          <Button type="submit" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2Icon className="animate-spin" aria-hidden="true" />
                Salvando...
              </>
            ) : (
              "Salvar"
            )}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  )
}

interface PanelTeamPhoneDialogProps {
  member: PanelTeamMember | null
  open: boolean
  openerRef: RefObject<HTMLElement | null>
  fallbackRef: RefObject<HTMLElement | null>
  onOpenChange: (open: boolean) => void
}

const PanelTeamPhoneDialog = ({
  member,
  open,
  openerRef,
  fallbackRef,
  onOpenChange,
}: PanelTeamPhoneDialogProps) => {
  const [isPending, setIsPending] = useState(false)

  const handleOpenChange = (next: boolean) => {
    if (isPending) return
    onOpenChange(next)
  }

  return (
    <Dialog open={open && member !== null} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        onCloseAutoFocus={(event) => {
          const opener = openerRef.current?.isConnected
            ? openerRef.current
            : fallbackRef.current
          if (opener?.isConnected) {
            event.preventDefault()
            opener.focus()
          }
        }}
        className="max-w-[calc(100%-2rem)] sm:max-w-sm"
      >
        {member && (
          <PanelTeamPhoneForm
            member={member}
            isPending={isPending}
            onPendingChange={setIsPending}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

export default PanelTeamPhoneDialog
