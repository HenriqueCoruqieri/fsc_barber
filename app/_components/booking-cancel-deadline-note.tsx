import { cn } from "../_lib/utils"
import { getBarbershopDay, getBarbershopTime } from "../_lib/booking-schedule"

interface BookingCancelDeadlineNoteProps {
  id: string
  deadline: Date
  expired: boolean
}

const BookingCancelDeadlineNote = ({
  id,
  deadline,
  expired,
}: BookingCancelDeadlineNoteProps) => {
  const [, month, day] = getBarbershopDay(deadline).split("-")
  const when = `${day}/${month} às ${getBarbershopTime(deadline)}`

  return (
    <p
      id={id}
      className={cn(
        "w-full text-center text-xs leading-relaxed",
        expired ? "text-foreground" : "text-muted-foreground",
      )}
    >
      {expired
        ? `O prazo para cancelar esta reserva terminou em ${when}. Fale com a barbearia.`
        : `Cancelamento disponível até ${when}. Depois disso, fale com a barbearia.`}
    </p>
  )
}

export default BookingCancelDeadlineNote
