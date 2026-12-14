"use client"

import { useState, type RefObject } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./ui/alert-dialog"
import { removeTeamMember } from "../_actions/remove-team-member"
import {
  PANEL_TEAM_MESSAGES,
  formatPanelTeamFutureBookings,
} from "../_constants/panel"

export interface PanelTeamRemoveTarget {
  id: string
  label: string
  invite: boolean
}

interface PanelTeamRemoveDialogProps {
  target: PanelTeamRemoveTarget | null
  open: boolean
  openerRef: RefObject<HTMLElement | null>
  fallbackRef: RefObject<HTMLElement | null>
  onOpenChange: (open: boolean) => void
}

const PanelTeamRemoveDialog = ({
  target,
  open,
  openerRef,
  fallbackRef,
  onOpenChange,
}: PanelTeamRemoveDialogProps) => {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)

  const handleOpenChange = (next: boolean) => {
    if (isPending) return
    onOpenChange(next)
  }

  const handleConfirm = async (event: React.MouseEvent) => {
    event.preventDefault()
    if (!target) return
    setIsPending(true)
    try {
      const result = await removeTeamMember(target.id)
      if (result.ok) {
        toast.success(
          target.invite
            ? PANEL_TEAM_MESSAGES.INVITE_CANCELED
            : PANEL_TEAM_MESSAGES.REMOVED,
        )
      } else {
        toast.error(
          result.code === "HAS_FUTURE_BOOKINGS" && result.futureBookingsCount
            ? formatPanelTeamFutureBookings(
                result.futureBookingsCount,
                "remove",
              )
            : PANEL_TEAM_MESSAGES[result.code],
        )
        if (
          result.code === "NOT_FOUND" ||
          result.code === "HAS_FUTURE_BOOKINGS"
        )
          router.refresh()
      }
      onOpenChange(false)
    } catch (error) {
      console.error(error)
      toast.error(PANEL_TEAM_MESSAGES.UNKNOWN)
      onOpenChange(false)
      router.refresh()
    } finally {
      setIsPending(false)
    }
  }

  return (
    <AlertDialog open={open && target !== null} onOpenChange={handleOpenChange}>
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          const opener = openerRef.current?.isConnected
            ? openerRef.current
            : fallbackRef.current
          if (opener?.isConnected) {
            event.preventDefault()
            opener.focus()
          }
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>
            {target?.invite
              ? `Cancelar convite de ${target.label}?`
              : `Remover ${target?.label ?? ""} da equipe?`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {target?.invite
              ? "O link enviado deixa de funcionar."
              : "A pessoa perde o acesso ao painel. A conta dela continua existindo."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Voltar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={handleConfirm}
          >
            {target?.invite
              ? isPending
                ? "Cancelando..."
                : "Cancelar convite"
              : isPending
                ? "Removendo..."
                : "Remover"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export default PanelTeamRemoveDialog
