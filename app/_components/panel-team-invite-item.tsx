import { MailIcon } from "lucide-react"
import { Badge } from "./ui/badge"
import type { PanelTeamInvite } from "../_lib/panel-team"

interface PanelTeamInviteItemProps {
  invite: PanelTeamInvite
}

const PanelTeamInviteItem = ({ invite }: PanelTeamInviteItemProps) => {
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
    </div>
  )
}

export default PanelTeamInviteItem
