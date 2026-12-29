import { useState, type RefObject } from "react"
import { useRouter } from "next/navigation"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./ui/alert-dialog"
import { Button } from "./ui/button"
import { removePanelClosure } from "../_actions/remove-panel-closure"
import {
  PANEL_CLOSURE_ERROR_CODES,
  PANEL_CLOSURE_MESSAGES,
} from "../_constants/closures"
import type { PanelClosureItem } from "../_lib/panel-closure"

interface PanelClosureRemoveDialogProps {
  closure: PanelClosureItem
  returnFocusRef: RefObject<HTMLElement | null>
  addButtonRef: RefObject<HTMLElement | null>
  onClose: () => void
}

const PanelClosureRemoveDialog = ({
  closure,
  returnFocusRef,
  addButtonRef,
  onClose,
}: PanelClosureRemoveDialogProps) => {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)

  const handleRemove = async () => {
    setIsPending(true)
    try {
      const result = await removePanelClosure(closure.id)
      if (result.ok) {
        toast.success(PANEL_CLOSURE_MESSAGES.REMOVED)
        returnFocusRef.current = addButtonRef.current
        onClose()
        router.refresh()
        return
      }
      if (result.code === PANEL_CLOSURE_ERROR_CODES.NOT_FOUND) {
        toast.info(PANEL_CLOSURE_MESSAGES.NOT_FOUND)
        returnFocusRef.current = addButtonRef.current
        onClose()
        router.refresh()
        return
      }
      toast.error(PANEL_CLOSURE_MESSAGES[result.code])
    } catch (error) {
      console.error(error)
      toast.error(PANEL_CLOSURE_MESSAGES.UNKNOWN)
    } finally {
      setIsPending(false)
    }
  }

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !isPending) onClose()
      }}
    >
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          const target = returnFocusRef.current
          if (target?.isConnected) {
            event.preventDefault()
            target.focus()
          }
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Remover fechamento?</AlertDialogTitle>
          <AlertDialogDescription>
            “{closure.title}”: {closure.detail}. Os horários desse período
            voltam a ficar disponíveis para reserva.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Voltar</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            className="text-white"
            disabled={isPending}
            onClick={handleRemove}
          >
            {isPending ? (
              <>
                <Loader2Icon className="animate-spin" aria-hidden="true" />
                Removendo...
              </>
            ) : (
              "Remover"
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export default PanelClosureRemoveDialog
