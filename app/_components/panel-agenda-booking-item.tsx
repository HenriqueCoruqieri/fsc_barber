"use client"

import { useState } from "react"
import { Avatar, AvatarFallback } from "./ui/avatar"
import { Badge } from "./ui/badge"
import { Sheet, SheetTrigger } from "./ui/sheet"
import PanelAgendaBookingSheet from "./panel-agenda-booking-sheet"
import { cn } from "../_lib/utils"
import {
  PANEL_AGENDA_BOOKING_STATUS,
  type PanelAgendaBooking,
  type PanelAgendaBookingStatus,
} from "../_lib/panel-agenda"

interface PanelAgendaBookingItemProps {
  booking: PanelAgendaBooking
}

const cardClass: Record<PanelAgendaBookingStatus, string> = {
  DONE: "bg-card text-muted-foreground border-border border-l-border hover:bg-muted",
  IN_PROGRESS:
    "bg-primary text-primary-foreground border-primary border-l-primary-foreground hover:bg-primary/90",
  CONFIRMED:
    "bg-primary/10 text-foreground border-primary/30 border-l-primary hover:bg-primary/20",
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
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const status = PANEL_AGENDA_BOOKING_STATUS[booking.status]

  return (
    <li className="flex gap-2">
      <div className="w-11 shrink-0 pt-3">
        <p className="text-sm font-bold tabular-nums">{booking.time}</p>
        <p className="text-muted-foreground text-[11px] whitespace-nowrap">
          {booking.durationLabel}
        </p>
      </div>
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetTrigger asChild>
          <button
            type="button"
            aria-label={`${booking.time}, ${booking.clientName}, ${booking.serviceName}, ${status.label}. Abrir detalhes`}
            className={cn(
              "focus-visible:outline-ring flex min-w-0 flex-1 cursor-pointer flex-col gap-1.5 rounded-xl border border-l-[3px] p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px]",
              cardClass[booking.status],
            )}
          >
            <span className="flex w-full items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2">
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
              </span>
              <Badge
                variant={status.variant}
                className={cn("shrink-0", badgeClass[booking.status])}
              >
                {status.label}
              </Badge>
            </span>
            <span
              className={cn(
                "block w-full truncate text-[13px]",
                serviceClass[booking.status],
              )}
            >
              {booking.serviceName}
            </span>
            <span
              className={cn(
                "block w-full truncate text-[13px]",
                serviceClass[booking.status],
              )}
            >
              Barbeiro: {booking.barberName}
            </span>
          </button>
        </SheetTrigger>
        <PanelAgendaBookingSheet
          booking={booking}
          onOpenChange={setIsSheetOpen}
        />
      </Sheet>
    </li>
  )
}

export default PanelAgendaBookingItem
