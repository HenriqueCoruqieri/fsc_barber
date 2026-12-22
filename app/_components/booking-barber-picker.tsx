import type { Ref } from "react"
import { CheckIcon, Loader2Icon } from "lucide-react"
import { Avatar, AvatarBadge, AvatarFallback, AvatarImage } from "./ui/avatar"
import { Button } from "./ui/button"
import { cn } from "../_lib/utils"
import type { DayBarber } from "../_lib/booking-barbers"
import { scrollInlineIntoViewOnMount } from "../_helpers/scroll-inline-into-view-on-mount"
import { scrollIntoViewOnMount } from "../_helpers/scroll-into-view-on-mount"

interface BookingBarberPickerProps {
  barbers: DayBarber[]
  selectedBarberId: string | undefined
  dayLabel: string
  isLoading: boolean
  hasError: boolean
  noBarbers: boolean
  closed: boolean
  disabled: boolean
  onSelectBarber: (barberId: string) => void
  onUnavailableBarber: (barber: DayBarber) => void
  onRetry: () => void
  ref?: Ref<HTMLDivElement>
}

const BookingBarberPicker = ({
  barbers,
  selectedBarberId,
  dayLabel,
  isLoading,
  hasError,
  noBarbers,
  closed,
  disabled,
  onSelectBarber,
  onUnavailableBarber,
  onRetry,
  ref,
}: BookingBarberPickerProps) => {
  return (
    <div ref={scrollIntoViewOnMount}>
      {!noBarbers && !closed && (
        <p className="text-muted-foreground mt-3 px-2 text-xs">
          Escolha o barbeiro
        </p>
      )}

      <div
        ref={ref}
        tabIndex={-1}
        role="group"
        aria-label={`Barbeiros em ${dayLabel}`}
        aria-busy={isLoading}
        className="focus-visible:ring-ring scrollbar-none mt-1 flex flex-nowrap gap-3 overflow-x-auto overscroll-x-contain border-b border-solid p-2 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
      >
        {hasError ? (
          <div className="mb-3 flex w-full flex-col items-start gap-2">
            <p className="text-destructive text-xs">
              Não foi possível carregar os horários.
            </p>
            <Button variant="outline" size="sm" onClick={onRetry}>
              Tentar novamente
            </Button>
          </div>
        ) : isLoading && barbers.length === 0 ? (
          <p className="text-muted-foreground mb-3 flex items-center gap-2 text-xs">
            <Loader2Icon className="size-4 animate-spin" aria-hidden />
            Carregando barbeiros...
          </p>
        ) : closed ? (
          <p className="text-foreground mb-3 text-xs">
            Barbearia fechada neste dia
          </p>
        ) : noBarbers ? (
          <p className="mb-3 text-xs">
            Nenhum barbeiro realiza este serviço no momento
          </p>
        ) : (
          barbers.map((barber) => {
            const selected = selectedBarberId === barber.id

            if (!barber.hasTimes) {
              return (
                <button
                  key={barber.id}
                  type="button"
                  title={barber.name}
                  aria-disabled="true"
                  aria-label={`${barber.name}, sem horários`}
                  aria-pressed={false}
                  disabled={disabled}
                  onClick={() => onUnavailableBarber(barber)}
                  className="focus-visible:ring-ring/50 mb-1 flex w-22 shrink-0 cursor-not-allowed flex-col items-center gap-1.5 rounded-xl p-2 text-center outline-none focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50"
                >
                  <Avatar className="size-11 opacity-50 grayscale">
                    {barber.image && <AvatarImage src={barber.image} alt="" />}
                    <AvatarFallback
                      className="text-base font-semibold"
                      aria-hidden="true"
                    >
                      {barber.initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-muted-foreground max-w-full truncate text-xs font-medium">
                    {barber.name}
                  </span>
                  <span className="text-muted-foreground text-[11px] leading-none">
                    Sem horários
                  </span>
                </button>
              )
            }

            return (
              <button
                key={barber.id}
                type="button"
                title={barber.name}
                aria-pressed={selected}
                disabled={disabled}
                ref={selected ? scrollInlineIntoViewOnMount : undefined}
                onClick={(event) => {
                  event.currentTarget.scrollIntoView({
                    block: "nearest",
                    inline: "center",
                  })
                  onSelectBarber(barber.id)
                }}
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
          })
        )}
      </div>
    </div>
  )
}

export default BookingBarberPicker
