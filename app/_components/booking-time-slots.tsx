import { Ref } from "react"
import { Loader2Icon } from "lucide-react"
import { Button } from "./ui/button"
import { scrollInlineIntoViewOnMount } from "../_lib/scroll-inline-into-view-on-mount"

interface BookingTimeSlotsProps {
  times: string[]
  selectedTime: string | undefined
  isLoading: boolean
  hasError: boolean
  noBarbers: boolean
  disabled: boolean
  onSelectTime: (time: string) => void
  onRetry: () => void
  ref?: Ref<HTMLDivElement>
}

const BookingTimeSlots = ({
  times,
  selectedTime,
  isLoading,
  hasError,
  noBarbers,
  disabled,
  onSelectTime,
  onRetry,
  ref,
}: BookingTimeSlotsProps) => {
  return (
    <>
      {!noBarbers && (
        <p className="text-muted-foreground mt-3 px-2 text-xs">
          Horários disponíveis
        </p>
      )}

      <div
        ref={ref}
        tabIndex={-1}
        role="group"
        aria-label="Horários disponíveis"
        aria-busy={isLoading}
        className="focus-visible:ring-ring scrollbar-none mt-1 flex flex-nowrap gap-3 overflow-x-auto overscroll-x-contain border-b border-solid p-2 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
      >
        {isLoading ? (
          <p className="text-muted-foreground mb-3 flex items-center gap-2 text-xs">
            <Loader2Icon className="size-4 animate-spin" aria-hidden />
            Carregando horários...
          </p>
        ) : hasError ? (
          <div className="mb-3 flex w-full flex-col items-start gap-2">
            <p className="text-destructive text-xs">
              Não foi possível carregar os horários.
            </p>
            <Button variant="outline" size="sm" onClick={onRetry}>
              Tentar novamente
            </Button>
          </div>
        ) : noBarbers ? (
          <p className="mb-3 text-xs">
            Nenhum barbeiro disponível nesta barbearia
          </p>
        ) : times.length > 0 ? (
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
          <p className="text-xs">Não há horários disponíveis para este dia</p>
        )}
      </div>
    </>
  )
}

export default BookingTimeSlots
