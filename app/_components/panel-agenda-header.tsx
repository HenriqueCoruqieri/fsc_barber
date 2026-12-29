import Link from "next/link"
import {
  CalendarOffIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
} from "lucide-react"
import PanelAgendaBarberChips from "./panel-agenda-barber-chips"
import PanelTimeBlockTrigger from "./panel-time-block-trigger"
import { Button } from "./ui/button"
import { getBarbershopNow } from "../_lib/booking-schedule"
import { cn } from "../_lib/utils"
import type { PanelAgenda } from "../_lib/panel-agenda"

interface PanelAgendaHeaderProps {
  agenda: PanelAgenda
}

const PanelAgendaHeader = ({ agenda }: PanelAgendaHeaderProps) => {
  const today = getBarbershopNow().day
  const { blockBarbers, selectedBarberId } = agenda
  const defaultBarberId = blockBarbers.some(
    (barber) => barber.id === selectedBarberId,
  )
    ? selectedBarberId
    : blockBarbers.length === 1
      ? blockBarbers[0].id
      : null

  return (
    <div className="shrink-0 px-4 pt-5">
      <div className="flex min-h-10 items-center justify-between gap-3">
        <h1 className="min-w-0 truncate text-xl font-bold">{agenda.title}</h1>
        {agenda.canBlock && (
          <PanelTimeBlockTrigger
            variant="icon"
            barbers={blockBarbers}
            defaultBarberId={defaultBarberId}
            defaultDay={agenda.day < today ? today : agenda.day}
            today={today}
          />
        )}
      </div>

      <div className="mt-5 flex items-center justify-between">
        <Button asChild variant="ghost" size="icon" className="size-10">
          <Link href={agenda.previousWeekHref} aria-label="Semana anterior">
            <ChevronLeftIcon className="size-4" aria-hidden="true" />
          </Link>
        </Button>
        <span className="text-[15px] font-semibold" aria-live="polite">
          {agenda.monthLabel}
        </span>
        <Button asChild variant="ghost" size="icon" className="size-10">
          <Link href={agenda.nextWeekHref} aria-label="Próxima semana">
            <ChevronRightIcon className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>

      <nav
        aria-label="Dias da semana"
        className="mt-2 grid grid-cols-7 gap-1.5"
      >
        {agenda.weekDays.map((weekDay) => (
          <Link
            key={weekDay.day}
            href={weekDay.href}
            aria-current={weekDay.isSelected ? "date" : undefined}
            aria-label={`${weekDay.weekdayName}, ${weekDay.dayNumber}${weekDay.isToday ? ", hoje" : ""}${weekDay.isClosed ? ", fechado" : ""}`}
            className={cn(
              "bg-card text-foreground focus-visible:outline-ring flex h-15 flex-col items-center justify-center gap-0.5 rounded-xl border outline-offset-2 focus-visible:outline-2",
              weekDay.isToday && "border-primary",
              weekDay.isSelected &&
                "bg-primary border-primary text-primary-foreground",
              weekDay.isClosed &&
                (weekDay.isSelected ? "opacity-70" : "opacity-50"),
            )}
          >
            <span
              className={cn(
                "text-[11px]",
                weekDay.isSelected
                  ? "text-primary-foreground"
                  : "text-muted-foreground",
              )}
              aria-hidden="true"
            >
              {weekDay.weekdayLabel}
            </span>
            <span
              className="text-base font-semibold tabular-nums"
              aria-hidden="true"
            >
              {weekDay.dayNumber}
            </span>
          </Link>
        ))}
      </nav>

      {agenda.chips.length > 0 && (
        <PanelAgendaBarberChips
          chips={agenda.chips}
          allBarbersHref={agenda.allBarbersHref}
          selectedBarberId={agenda.selectedBarberId}
        />
      )}

      <div
        className={cn(
          "mt-4 flex items-center justify-between gap-2",
          agenda.closureLabel ? "mb-1.5" : "mb-3",
        )}
      >
        <p
          aria-live="polite"
          className="text-muted-foreground min-w-0 truncate text-xs font-bold tracking-wider uppercase"
        >
          {agenda.summaryLabel}
        </p>
        <p className="text-muted-foreground shrink-0 text-xs tabular-nums">
          {agenda.hoursLabel ?? "Fechado"}
        </p>
      </div>
      {agenda.closureLabel && (
        <p className="mb-3 flex items-start gap-1.5 text-xs">
          {agenda.hoursLabel === null ? (
            <CalendarOffIcon
              className="mt-0.5 size-3.5 shrink-0"
              aria-hidden="true"
            />
          ) : (
            <ClockIcon
              className="mt-0.5 size-3.5 shrink-0"
              aria-hidden="true"
            />
          )}
          <span
            className={cn(
              "min-w-0 break-words",
              agenda.hoursLabel === null
                ? "text-foreground font-medium"
                : "text-muted-foreground",
            )}
          >
            {agenda.closureLabel}
          </span>
        </p>
      )}
    </div>
  )
}

export default PanelAgendaHeader
