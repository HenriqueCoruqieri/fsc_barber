"use client"

import { useState, type MouseEvent } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { removePanelTimeBlock } from "../_actions/remove-panel-time-block"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./ui/alert-dialog"
import { Avatar, AvatarFallback } from "./ui/avatar"
import { Badge } from "./ui/badge"
import { Button } from "./ui/button"
import {
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "./ui/sheet"
import {
  PANEL_TIME_BLOCK_ERROR_CODES,
  PANEL_TIME_BLOCK_MESSAGES,
} from "../_constants/time-blocks"
import type { PanelAgendaBlock } from "../_lib/panel-agenda"
import { cn } from "../_lib/utils"

interface PanelTimeBlockDetailSheetProps {
  block: PanelAgendaBlock
  canBlock: boolean
  onOpenChange: (open: boolean) => void
}

const PanelTimeBlockDetailSheet = ({
  block,
  canBlock,
  onOpenChange,
}: PanelTimeBlockDetailSheetProps) => {
  const router = useRouter()
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [isPending, setIsPending] = useState(false)

  const handleConfirmOpenChange = (isOpen: boolean) => {
    if (!isPending) setIsConfirmOpen(isOpen)
  }

  const handleConfirm = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    setIsPending(true)
    try {
      const result = await removePanelTimeBlock(block.id)
      if (result.ok) {
        setIsConfirmOpen(false)
        onOpenChange(false)
        toast.success(PANEL_TIME_BLOCK_MESSAGES.REMOVED)
        router.refresh()
        return
      }
      setIsConfirmOpen(false)
      if (result.code === PANEL_TIME_BLOCK_ERROR_CODES.NOT_FOUND) {
        onOpenChange(false)
        toast.info(PANEL_TIME_BLOCK_MESSAGES.NOT_FOUND)
        router.refresh()
        return
      }
      toast.error(PANEL_TIME_BLOCK_MESSAGES[result.code])
    } catch (error) {
      console.error(error)
      setIsConfirmOpen(false)
      toast.error(PANEL_TIME_BLOCK_MESSAGES.UNKNOWN)
      router.refresh()
    } finally {
      setIsPending(false)
    }
  }

  const details = [
    { label: "Barbeiro", value: block.barberName },
    { label: "Data", value: block.dateLabel },
    {
      label: "Horário",
      value: `${block.time} – ${block.endTime}`,
      numeric: true,
    },
    { label: "Duração", value: block.durationLabel },
  ]

  return (
    <SheetContent
      side="bottom"
      showCloseButton={false}
      className="mx-auto max-h-[65dvh] w-full max-w-md gap-0 rounded-t-2xl p-0"
    >
      <SheetHeader className="shrink-0 border-b p-4 pb-3">
        <SheetTitle className="font-semibold">Detalhes do bloqueio</SheetTitle>
        <SheetDescription className="sr-only">
          {`Bloqueio de ${block.barberName} das ${block.time} às ${block.endTime}`}
        </SheetDescription>
      </SheetHeader>

      <div className="scrollbar-none flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 py-4">
        <div className="flex items-center gap-3">
          <Avatar>
            <AvatarFallback className="text-sm font-bold" aria-hidden="true">
              {block.barberInitials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold break-words">
              {block.reason}
            </p>
            <Badge variant="outline" className="mt-1 w-fit">
              Bloqueado
            </Badge>
          </div>
        </div>

        <dl className="divide-y rounded-xl border">
          {details.map((detail) => (
            <div
              key={detail.label}
              className="flex items-start justify-between gap-4 px-3 py-3"
            >
              <dt className="text-muted-foreground shrink-0 text-sm">
                {detail.label}
              </dt>
              <dd
                className={cn(
                  "min-w-0 text-right text-sm font-medium break-words",
                  detail.numeric && "tabular-nums",
                )}
              >
                {detail.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <SheetFooter className="shrink-0 border-t p-4">
        {block.canRemove && (
          <AlertDialog
            open={isConfirmOpen}
            onOpenChange={handleConfirmOpenChange}
          >
            <AlertDialogTrigger asChild>
              <Button variant="destructive" className="h-10 w-full">
                Remover bloqueio
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Remover bloqueio?</AlertDialogTitle>
                <AlertDialogDescription>
                  {`O horário volta a ficar disponível para reserva com ${block.barberName}.`}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={isPending}>
                  Voltar
                </AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  disabled={isPending}
                  onClick={handleConfirm}
                >
                  {isPending ? "Removendo..." : "Remover"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
        {!block.canRemove && canBlock && (
          <p className="text-muted-foreground text-xs">
            Bloqueios que já terminaram não podem ser removidos.
          </p>
        )}
        <SheetClose asChild>
          <Button variant="outline" className="h-10 w-full">
            Fechar
          </Button>
        </SheetClose>
      </SheetFooter>
    </SheetContent>
  )
}

export default PanelTimeBlockDetailSheet
