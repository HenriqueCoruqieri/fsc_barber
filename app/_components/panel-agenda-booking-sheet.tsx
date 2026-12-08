"use client"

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
  PANEL_AGENDA_BOOKING_STATUS,
  type PanelAgendaBooking,
} from "../_lib/panel-agenda"
import { formatPanelPrice } from "../_lib/panel-dashboard"

interface PanelAgendaBookingSheetProps {
  booking: PanelAgendaBooking
}

const PanelAgendaBookingSheet = ({ booking }: PanelAgendaBookingSheetProps) => {
  const status = PANEL_AGENDA_BOOKING_STATUS[booking.status]
  const badgeVariant =
    booking.status === "IN_PROGRESS" ? "default" : status.variant

  const details = [
    { label: "Serviço", value: booking.serviceName },
    { label: "Data", value: booking.dateLabel },
    {
      label: "Horário",
      value: `${booking.time} – ${booking.endTime}`,
      numeric: true,
    },
    { label: "Duração", value: booking.durationLabel },
    {
      label: "Valor",
      value: formatPanelPrice(booking.price),
      numeric: true,
      strong: true,
    },
  ]

  return (
    <SheetContent
      side="bottom"
      showCloseButton={false}
      className="mx-auto max-h-[65dvh] w-full max-w-md gap-0 rounded-t-2xl p-0"
    >
      <SheetHeader className="shrink-0 border-b p-4 pb-3">
        <SheetTitle className="font-semibold">Detalhes da reserva</SheetTitle>
        <SheetDescription className="sr-only">
          {`Informações da reserva de ${booking.clientName} às ${booking.time}`}
        </SheetDescription>
      </SheetHeader>

      <div className="scrollbar-none flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 py-4">
        <div className="flex items-center gap-3">
          <Avatar>
            <AvatarFallback className="text-sm font-bold" aria-hidden="true">
              {booking.clientInitials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold break-words">
              {booking.clientName}
            </p>
            <Badge variant={badgeVariant} className="mt-1 w-fit">
              {status.label}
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
                className={`min-w-0 text-right text-sm break-words ${detail.strong ? "font-semibold" : "font-medium"} ${detail.numeric ? "tabular-nums" : ""}`}
              >
                {detail.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <SheetFooter className="shrink-0 border-t p-4">
        <SheetClose asChild>
          <Button variant="outline" className="h-10 w-full">
            Fechar
          </Button>
        </SheetClose>
      </SheetFooter>
    </SheetContent>
  )
}

export default PanelAgendaBookingSheet
