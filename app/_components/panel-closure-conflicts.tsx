import Link from "next/link"
import { TriangleAlertIcon } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "./ui/alert"
import { focusOnMount } from "../_helpers/focus-on-mount"
import type { PanelClosureConflict } from "../_lib/panel-closure"

interface PanelClosureConflictsProps {
  bookings: PanelClosureConflict[]
  bookingsCount: number
  isSpecialHours: boolean
  title?: string
  description?: string
}

const getDescription = (count: number, isSpecialHours: boolean) => {
  if (isSpecialHours) {
    return count === 1
      ? "Há 1 reserva que não cabe no horário especial. Cancele-a na Agenda e tente de novo."
      : `Há ${count} reservas que não cabem no horário especial. Cancele-as na Agenda e tente de novo.`
  }
  return count === 1
    ? "Há 1 reserva neste período. Cancele-a na Agenda e tente de novo."
    : `Há ${count} reservas neste período. Cancele-as na Agenda e tente de novo.`
}

const PanelClosureConflicts = ({
  bookings,
  bookingsCount,
  isSpecialHours,
  title = "Não é possível fechar",
  description,
}: PanelClosureConflictsProps) => {
  return (
    <Alert
      ref={focusOnMount}
      variant="destructive"
      role="alert"
      tabIndex={-1}
      className="flex-col"
    >
      <TriangleAlertIcon aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        {description ?? getDescription(bookingsCount, isSpecialHours)}
        <ul className="mt-2 flex flex-col divide-y">
          {bookings.map((booking) => (
            <li
              key={booking.id}
              className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-2 text-[13px]"
            >
              <div className="min-w-0">
                <span className="font-medium tabular-nums">
                  {booking.dateLabel} · {booking.time}
                </span>
                <p className="text-muted-foreground break-words">
                  {booking.clientName}, com {booking.barberName}
                </p>
              </div>
              <Link
                href={booking.agendaHref}
                target="_blank"
                rel="noopener"
                className="font-medium underline-offset-2 hover:underline focus-visible:outline-2"
              >
                Ver na Agenda
                <span className="sr-only">
                  {" "}
                  de {booking.dateLabel} às {booking.time} (abre em nova aba)
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {bookingsCount > bookings.length && (
          <p className="text-muted-foreground mt-2 text-xs">
            Mostrando {bookings.length} de {bookingsCount} reservas.
          </p>
        )}
      </AlertDescription>
    </Alert>
  )
}

export default PanelClosureConflicts
