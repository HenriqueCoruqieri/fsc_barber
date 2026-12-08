import { Avatar, AvatarFallback } from "./ui/avatar"
import { Badge } from "./ui/badge"
import { cn } from "../_lib/utils"
import {
  PANEL_AGENDA_BOOKING_STATUS,
  type PanelAgenda,
  type PanelAgendaBookingStatus,
} from "../_lib/panel-agenda"

interface PanelAgendaBookingItemProps {
  booking: PanelAgenda["bookings"][number]
}

const cardClass: Record<PanelAgendaBookingStatus, string> = {
  DONE: "bg-card text-muted-foreground border-border border-l-border",
  IN_PROGRESS:
    "bg-primary text-primary-foreground border-primary border-l-primary-foreground",
  CONFIRMED: "bg-primary/10 text-foreground border-primary/30 border-l-primary",
}

const serviceClass: Record<PanelAgendaBookingStatus, string> = {
  DONE: "text-muted-foreground",
  IN_PROGRESS: "text-primary-foreground/80",
  CONFIRMED: "text-muted-foreground",
}

const avatarClass: Record<PanelAgendaBookingStatus, string> = {
  DONE: "text-muted-foreground",
  IN_PROGRESS: "bg-primary-foreground/20 text-primary-foreground",
  CONFIRMED: "",
}

const badgeClass: Record<PanelAgendaBookingStatus, string> = {
  DONE: "",
  IN_PROGRESS: "bg-primary-foreground/20 text-primary-foreground",
  CONFIRMED: "",
}

const PanelAgendaBookingItem = ({ booking }: PanelAgendaBookingItemProps) => {
  const status = PANEL_AGENDA_BOOKING_STATUS[booking.status]

  return (
    <li className="flex gap-2">
      <div className="w-11 shrink-0 pt-3">
        <p className="text-sm font-bold tabular-nums">{booking.time}</p>
        <p className="text-muted-foreground text-[11px] whitespace-nowrap">
          {booking.durationLabel}
        </p>
      </div>
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col gap-1.5 rounded-xl border border-l-[3px] p-3",
          cardClass[booking.status],
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <Avatar size="sm">
              <AvatarFallback
                className={cn(
                  "text-[10px] font-bold",
                  avatarClass[booking.status],
                )}
                aria-hidden="true"
              >
                {booking.clientInitials}
              </AvatarFallback>
            </Avatar>
            <span className="truncate text-sm font-semibold">
              {booking.clientName}
            </span>
          </div>
          <Badge
            variant={status.variant}
            className={cn("shrink-0", badgeClass[booking.status])}
          >
            {status.label}
          </Badge>
        </div>
        <p className={cn("truncate text-[13px]", serviceClass[booking.status])}>
          {booking.serviceName}
        </p>
      </div>
    </li>
  )
}

export default PanelAgendaBookingItem
