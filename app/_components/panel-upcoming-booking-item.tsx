import { Avatar, AvatarFallback } from "./ui/avatar"
import { Badge } from "./ui/badge"
import { Card } from "./ui/card"
import formatPrice from "../_helpers/format-price"
import {
  PANEL_BOOKING_STATUS,
  type PanelDashboard,
} from "../_lib/panel-dashboard"

interface PanelUpcomingBookingItemProps {
  booking: PanelDashboard["upcoming"][number]
}

const PanelUpcomingBookingItem = ({
  booking,
}: PanelUpcomingBookingItemProps) => {
  const status = PANEL_BOOKING_STATUS[booking.status]

  return (
    <Card className="flex-row items-stretch gap-0 py-0">
      <div className="flex min-w-0 flex-1 flex-col gap-1 py-2.5 pr-2 pl-4">
        <Badge variant={status.variant}>{status.label}</Badge>
        <p className="truncate text-[15px] leading-5 font-semibold">
          {booking.serviceName}
        </p>
        <div className="flex min-w-0 items-center gap-2">
          <Avatar size="sm">
            <AvatarFallback
              className="text-[10px] font-bold"
              aria-hidden="true"
            >
              {booking.clientInitials}
            </AvatarFallback>
          </Avatar>
          <span className="truncate text-sm">{booking.clientName}</span>
        </div>
        <p className="text-muted-foreground truncate text-xs">
          Barbeiro: {booking.barberName}
        </p>
      </div>
      <div className="border-border flex shrink-0 flex-col items-center justify-center gap-0.5 border-l-[3px] px-4">
        <span className="text-xl font-medium tabular-nums">{booking.time}</span>
        <span className="text-muted-foreground text-xs tabular-nums">
          {formatPrice(booking.price)}
        </span>
      </div>
    </Card>
  )
}

export default PanelUpcomingBookingItem
