import type { Ref } from "react"
import { CheckIcon } from "lucide-react"
import { Avatar, AvatarBadge, AvatarFallback, AvatarImage } from "./ui/avatar"
import { cn } from "../_lib/utils"
import type { BookingBarber } from "../_lib/booking-barbers"
import { scrollIntoViewOnMount } from "../_lib/scroll-into-view-on-mount"

interface BookingBarberPickerProps {
  barbers: BookingBarber[]
  selectedBarberId: string | undefined
  time: string
  disabled: boolean
  onSelectBarber: (barberId: string) => void
  ref?: Ref<HTMLDivElement>
}

const BookingBarberPicker = ({
  barbers,
  selectedBarberId,
  time,
  disabled,
  onSelectBarber,
  ref,
}: BookingBarberPickerProps) => {
  return (
    <div ref={scrollIntoViewOnMount}>
      <p className="text-muted-foreground mt-3 px-2 text-xs">
        Barbeiros disponíveis
      </p>

      <div
        ref={ref}
        tabIndex={-1}
        role="group"
        aria-label={`Barbeiros disponíveis às ${time}`}
        className="focus-visible:ring-ring mt-1 flex flex-nowrap gap-3 overflow-x-auto border-b border-solid p-2 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset [&::-webkit-scrollbar]:hidden"
      >
        {barbers.map((barber) => {
          const selected = selectedBarberId === barber.id

          return (
            <button
              key={barber.id}
              type="button"
              title={barber.name}
              aria-pressed={selected}
              disabled={disabled}
              onClick={() => onSelectBarber(barber.id)}
              className={cn(
                "focus-visible:ring-ring/50 mb-1 flex w-22 shrink-0 flex-col items-center gap-1.5 rounded-xl p-2 text-center transition-colors outline-none focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50",
                selected ? "bg-primary/10" : "hover:bg-accent",
              )}
            >
              <Avatar
                className={cn(
                  "size-11",
                  selected &&
                    "ring-primary ring-offset-background ring-2 ring-offset-2",
                )}
              >
                {barber.image && <AvatarImage src={barber.image} alt="" />}
                <AvatarFallback
                  className="text-base font-semibold"
                  aria-hidden="true"
                >
                  {barber.initials}
                </AvatarFallback>
                {selected && (
                  <AvatarBadge className="group-data-[size=default]/avatar:size-5 group-data-[size=default]/avatar:[&>svg]:size-3">
                    <CheckIcon aria-hidden="true" />
                  </AvatarBadge>
                )}
              </Avatar>
              <span
                className={cn(
                  "max-w-full truncate text-xs",
                  selected
                    ? "text-primary font-semibold"
                    : "text-foreground font-medium",
                )}
              >
                {barber.name}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default BookingBarberPicker
