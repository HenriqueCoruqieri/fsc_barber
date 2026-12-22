import type { Ref } from "react"
import { Button } from "./ui/button"
import { scrollInlineIntoViewOnMount } from "../_helpers/scroll-inline-into-view-on-mount"
import { scrollIntoViewOnMount } from "../_helpers/scroll-into-view-on-mount"

interface BookingTimeSlotsProps {
  barberName: string
  times: string[]
  selectedTime: string | undefined
  isLoading: boolean
  disabled: boolean
  onSelectTime: (time: string) => void
  ref?: Ref<HTMLDivElement>
}

const BookingTimeSlots = ({
  barberName,
  times,
  selectedTime,
  isLoading,
  disabled,
  onSelectTime,
  ref,
}: BookingTimeSlotsProps) => {
  return (
    <div ref={scrollIntoViewOnMount}>
      <p className="text-muted-foreground mt-3 flex gap-1 px-2 text-xs">
        <span className="shrink-0">Horários com</span>
        <span className="truncate">{barberName}</span>
      </p>

      <div
        ref={ref}
        tabIndex={-1}
        role="group"
        aria-label={`Horários disponíveis com ${barberName}`}
        aria-busy={isLoading}
        className="focus-visible:ring-ring scrollbar-none mt-1 flex flex-nowrap gap-3 overflow-x-auto overscroll-x-contain border-b border-solid p-2 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
      >
        {times.length > 0 ? (
          times.map((time) => (
            <Button
              key={time}
              variant={selectedTime === time ? "default" : "outline"}
              aria-pressed={selectedTime === time}
              disabled={disabled}
              className="mb-3 shrink-0 rounded-full whitespace-nowrap"
              ref={
                selectedTime === time ? scrollInlineIntoViewOnMount : undefined
              }
              onClick={(event) => {
                event.currentTarget.scrollIntoView({
                  block: "nearest",
                  inline: "center",
                })
                onSelectTime(time)
              }}
            >
              {time}
            </Button>
          ))
        ) : (
          <p className="text-xs">
            Não há horários disponíveis com {barberName} neste dia
          </p>
        )}
      </div>
    </div>
  )
}

export default BookingTimeSlots
