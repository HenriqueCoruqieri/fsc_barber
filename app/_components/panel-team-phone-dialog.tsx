"use client"

import type { RefObject } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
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
import type { PanelTeamMember } from "../_lib/panel-team"
import {
  panelTeamPhoneSchema,
  type PanelTeamPhoneFormInput,
} from "../_lib/panel-team-schemas"

interface PanelTeamPhoneFormProps {
  member: PanelTeamMember
  isPending: boolean
}

const PanelTeamPhoneForm = ({ member, isPending }: PanelTeamPhoneFormProps) => {
  const form = useForm<PanelTeamPhoneFormInput>({
    resolver: zodResolver(panelTeamPhoneSchema),
    mode: "onTouched",
    defaultValues: { phone: member.phoneInput },
  })

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(() => undefined)}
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
  const isPending = false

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
        {member && <PanelTeamPhoneForm member={member} isPending={isPending} />}
      </DialogContent>
    </Dialog>
  )
}

export default PanelTeamPhoneDialog
