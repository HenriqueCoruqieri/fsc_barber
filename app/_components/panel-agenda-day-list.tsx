import { Fragment } from "react"
import { CalendarCheckIcon } from "lucide-react"
import PanelAgendaBlockItem from "./panel-agenda-block-item"
import PanelAgendaBookingItem from "./panel-agenda-booking-item"
import PanelAgendaNowLine from "./panel-agenda-now-line"
import type {
  PanelAgenda,
  PanelAgendaBlock,
  PanelAgendaBooking,
} from "../_lib/panel-agenda"

interface PanelAgendaDayListProps {
  agenda: PanelAgenda
}

type DayEntry =
  | { kind: "booking"; time: string; booking: PanelAgendaBooking }
  | { kind: "block"; time: string; block: PanelAgendaBlock }

const PanelAgendaDayList = ({ agenda }: PanelAgendaDayListProps) => {
  const { bookings, blocks, nowTime, isToday } = agenda
  const entries: DayEntry[] = [
    ...bookings.map(
      (booking): DayEntry => ({ kind: "booking", time: booking.time, booking }),
    ),
    ...blocks.map(
      (block): DayEntry => ({ kind: "block", time: block.time, block }),
    ),
  ].sort((a, b) => a.time.localeCompare(b.time))

  const showNowLine = isToday && nowTime !== null && entries.length > 0
  const firstAfterNow = showNowLine
    ? entries.findIndex((entry) => entry.time > nowTime)
    : -1
  const nowLine = showNowLine ? <PanelAgendaNowLine time={nowTime} /> : null
  const nowPosition = showNowLine
    ? firstAfterNow === -1
      ? entries.length
      : firstAfterNow
    : -1

  return (
    <div
      key={`${agenda.day}:${agenda.selectedBarberId ?? "all"}`}
      role="region"
      aria-label={`Agendamentos de ${agenda.dayLabel}`}
      tabIndex={0}
      className="scrollbar-none focus-visible:outline-ring min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 outline-offset-[-2px] focus-visible:outline-2"
    >
      {entries.length === 0 ? (
        <div className="text-muted-foreground flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center">
          <CalendarCheckIcon className="size-6" aria-hidden="true" />
          <p className="text-foreground text-sm font-medium">
            {agenda.emptyLabel}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {entries.map((entry, index) => (
            <Fragment
              key={entry.kind === "booking" ? entry.booking.id : entry.block.id}
            >
              {index === nowPosition ? nowLine : null}
              {entry.kind === "booking" ? (
                <PanelAgendaBookingItem booking={entry.booking} />
              ) : (
                <PanelAgendaBlockItem
                  block={entry.block}
                  canBlock={agenda.canBlock}
                />
              )}
            </Fragment>
          ))}
          {nowPosition === entries.length ? nowLine : null}
        </ul>
      )}
    </div>
  )
}

export default PanelAgendaDayList
