import { Fragment } from "react"
import { CalendarCheckIcon } from "lucide-react"
import PanelAgendaBookingItem from "./panel-agenda-booking-item"
import PanelAgendaNowLine from "./panel-agenda-now-line"
import type { PanelAgenda } from "../_lib/panel-agenda"

interface PanelAgendaDayListProps {
  agenda: PanelAgenda
}

const PanelAgendaDayList = ({ agenda }: PanelAgendaDayListProps) => {
  const { bookings, nowIndex, nowTime } = agenda
  const nowLine =
    nowIndex !== null && nowTime !== null ? (
      <PanelAgendaNowLine time={nowTime} />
    ) : null

  return (
    <div
      key={`${agenda.day}:${agenda.selectedBarberId ?? "all"}`}
      role="region"
      aria-label={`Agendamentos de ${agenda.dayLabel}`}
      tabIndex={0}
      className="scrollbar-none focus-visible:outline-ring min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 outline-offset-[-2px] focus-visible:outline-2"
    >
      {bookings.length === 0 ? (
        <div className="text-muted-foreground flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center">
          <CalendarCheckIcon className="size-6" aria-hidden="true" />
          <p className="text-foreground text-sm font-medium">
            {agenda.emptyLabel}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {bookings.map((booking, index) => (
            <Fragment key={booking.id}>
              {index === nowIndex ? nowLine : null}
              <PanelAgendaBookingItem booking={booking} />
            </Fragment>
          ))}
          {nowIndex === bookings.length ? nowLine : null}
        </ul>
      )}
    </div>
  )
}

export default PanelAgendaDayList
