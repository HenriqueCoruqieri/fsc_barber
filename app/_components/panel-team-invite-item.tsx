"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2Icon, MailIcon } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "./ui/badge"
import { Button } from "./ui/button"
import { resendTeamInvite } from "../_actions/resend-team-invite"
import { PANEL_TEAM_MESSAGES } from "../_constants/panel"
import type { PanelTeamInvite } from "../_lib/panel-team"

interface PanelTeamInviteItemProps {
  invite: PanelTeamInvite
  onCancel: (id: string, opener: HTMLElement | null) => void
}

const PanelTeamInviteItem = ({
  invite,
  onCancel,
}: PanelTeamInviteItemProps) => {
  const router = useRouter()
  const [isResending, setIsResending] = useState(false)
  const cancelRef = useRef<HTMLButtonElement>(null)

  const handleResend = async () => {
    setIsResending(true)
    try {
      const result = await resendTeamInvite(invite.id)
      if (result.ok) {
        toast.success(PANEL_TEAM_MESSAGES.INVITE_RESENT)
        return
      }
      if (result.code === "NOT_PENDING") {
        toast.info(PANEL_TEAM_MESSAGES.NOT_PENDING)
        router.refresh()
        return
      }
      toast.error(PANEL_TEAM_MESSAGES[result.code])
      if (result.code === "NOT_FOUND") router.refresh()
    } catch (error) {
      console.error(error)
      toast.error(PANEL_TEAM_MESSAGES.UNKNOWN)
    } finally {
      setIsResending(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-dashed p-4">
      <div className="flex items-start gap-3">
        <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-full">
          <MailIcon className="size-[18px]" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold break-words">{invite.name}</h2>
            <Badge variant="secondary">Convite pendente</Badge>
          </div>
          <p className="text-muted-foreground mt-0.5 text-[13px] break-words">
            {invite.email} · Barbeiro ·{" "}
            <span className={invite.expired ? "text-destructive" : undefined}>
              {invite.expiresLabel}
            </span>
          </p>
          {invite.phoneInput && (
            <p className="text-muted-foreground text-[13px]">
              {invite.phoneInput}
            </p>
          )}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2" aria-busy={isResending}>
        <Button
          type="button"
          variant={invite.expired ? "default" : "outline"}
          className="h-9"
          disabled={isResending}
          onClick={handleResend}
        >
          {isResending ? (
            <>
              <Loader2Icon className="animate-spin" aria-hidden="true" />
              Reenviando...
            </>
          ) : (
            "Reenviar"
          )}
        </Button>
        <Button
          ref={cancelRef}
          type="button"
          variant="destructive"
          className="h-9"
          disabled={isResending}
          onClick={() => onCancel(invite.id, cancelRef.current)}
        >
          Cancelar convite
        </Button>
      </div>
    </div>
  )
}

export default PanelTeamInviteItem
