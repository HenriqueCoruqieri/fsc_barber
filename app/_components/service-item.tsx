"use client"

import ServiceImage from "./service-image"
import { Button } from "./ui/button"
import { Card, CardContent } from "./ui/card"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "./ui/sheet"
import { Calendar } from "./ui/calendar"
import { ptBR } from "date-fns/locale"
import { useMemo, useRef, useState } from "react"
import { format } from "date-fns"
import { Loader2Icon, MailWarningIcon } from "lucide-react"
import { Barbershop } from "@prisma/client"
import { createBooking } from "../_actions/create-booking"
import { useSession } from "next-auth/react"
import { toast } from "sonner"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog"
import SignInDialog from "./sign-in-dialog"
import ResendVerificationButton from "./resend-verification-button"
import BookingBarberPicker from "./booking-barber-picker"
import formatPrice from "../_helpers/format-price"
import BookingSummary from "./booking-summary"
import BookingTimeSlots from "./booking-time-slots"
import useDayBookings from "../_hooks/use-day-bookings"
import { cn } from "../_lib/utils"
import { useRouter } from "next/navigation"
import {
  barbershopDateTimeToDate,
  barbershopDayToLocalDate,
  getBarbershopNow,
  getBookingWindowLastDay,
} from "../_lib/booking-schedule"
import {
  getBarberTimeList,
  type DayAvailability,
} from "../_lib/booking-barbers"
import {
  BOOKING_ERROR_CODES,
  BOOKING_MESSAGES,
  BookingErrorCode,
} from "../_constants/booking"

export type ServiceItemService = {
  id: string
  name: string
  description: string
  imageUrl: string | null
  barbershopId: string
  price: number
  durationMinutes: number
}

interface ServiceItemProps {
  service: ServiceItemService
  barbershop: Pick<Barbershop, "name">
  emailVerificationRequired: boolean
  openWeekdays: number[]
  closedDays: string[]
  bookingWindowDays: number
}

const RELOAD_TIMES_CODES: BookingErrorCode[] = [
  BOOKING_ERROR_CODES.SLOT_TAKEN,
  BOOKING_ERROR_CODES.PAST_DATE,
  BOOKING_ERROR_CODES.OUTSIDE_SCHEDULE,
  BOOKING_ERROR_CODES.TOO_SOON,
  BOOKING_ERROR_CODES.OUTSIDE_BOOKING_WINDOW,
  BOOKING_ERROR_CODES.CLOSED_DAY,
  BOOKING_ERROR_CODES.BARBER_BLOCKED,
]

const WEEKDAY_NAMES = [
  "domingo",
  "segunda",
  "terça",
  "quarta",
  "quinta",
  "sexta",
  "sábado",
]

const formatClosedDaysHint = (closedWeekdays: number[]) => {
  if (closedWeekdays.length === 0) return ""
  if (closedWeekdays.length === WEEKDAY_NAMES.length) {
    return "Esta barbearia está sem dias de funcionamento no momento."
  }
  const names = closedWeekdays.map((weekday) => WEEKDAY_NAMES[weekday])
  const list =
    names.length === 1
      ? names[0]
      : `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`
  return `Dias fechados: ${list}.`
}

const formatAvailableTimes = (count: number) =>
  count === 1 ? "1 horário disponível" : `${count} horários disponíveis`

const ServiceItem = ({
  service,
  barbershop,
  emailVerificationRequired,
  openWeekdays,
  closedDays,
  bookingWindowDays,
}: ServiceItemProps) => {
  const router = useRouter()
  const { data, status } = useSession()
  const sessionIsLoading = status === "loading"
  const [signInDialogIsOpen, setSignInDialogIsOpen] = useState(false)
  const [verifyDialogIsOpen, setVerifyDialogIsOpen] = useState(false)
  const [selectedTime, setSelectedTime] = useState<string | undefined>(
    undefined,
  )
  const [selectedBarberId, setSelectedBarberId] = useState<string | undefined>(
    undefined,
  )
  const [bookingSheetIsOpen, setBookingSheetIsOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const {
    selectedDay,
    barbers,
    isLoadingTimes,
    loadError,
    statusMessage,
    selectDay,
    retry,
    reset,
    isSelectedDay,
    reloadTimes,
    clearStatusMessage,
    announce,
    getTimesForBarber,
    noBarbers,
    closed,
  } = useDayBookings({ serviceId: service.id })
  const bookingButtonRef = useRef<HTMLButtonElement>(null)
  const returnFocusToBookingButton = (event: Event) => {
    event.preventDefault()
    bookingButtonRef.current?.focus()
  }
  const timeListRef = useRef<HTMLDivElement>(null)
  const barberListRef = useRef<HTMLDivElement>(null)
  const isSubmittingRef = useRef(false)
  const pendingBarberRef = useRef<{ id: string; name: string } | undefined>(
    undefined,
  )

  const selectedDate = useMemo(() => {
    if (!selectedDay || !selectedTime) return
    return barbershopDateTimeToDate(
      format(selectedDay, "yyyy-MM-dd"),
      selectedTime,
    )
  }, [selectedDay, selectedTime])

  const selectedBarber = barbers.find(
    (barber) => barber.id === selectedBarberId,
  )
  const barberTimes = selectedBarber ? getTimesForBarber(selectedBarber.id) : []
  const allBarbersWithoutTimes =
    barbers.length > 0 && barbers.every((barber) => !barber.hasTimes)

  const handleBookingClick = () => {
    if (sessionIsLoading) return
    if (!data?.user) {
      return setSignInDialogIsOpen(true)
    }
    if (emailVerificationRequired) {
      return setVerifyDialogIsOpen(true)
    }
    return setBookingSheetIsOpen(true)
  }

  const handleBookingSheetOpenChange = () => {
    reset()
    setSelectedTime(undefined)
    setSelectedBarberId(undefined)
    pendingBarberRef.current = undefined
    setBookingSheetIsOpen(false)
  }

  const handleSheetOpenChange = () => {
    if (isSubmitting) return
    handleBookingSheetOpenChange()
  }

  const getDayKey = (day: Date) => format(day, "yyyy-MM-dd")

  const getDayLabel = (day: Date) =>
    format(day, "d 'de' MMMM", { locale: ptBR })

  const applyLoadedDay = (loaded: DayAvailability | undefined, day: Date) => {
    if (!loaded || !isSelectedDay(day)) return
    const previousBarber = pendingBarberRef.current
    pendingBarberRef.current = undefined
    if (loaded.barbers.length === 0) return
    const dayKey = getDayKey(day)
    const withTimes = loaded.barbers.filter(
      (barber) => getBarberTimeList(loaded, dayKey, barber.id).length > 0,
    )
    if (withTimes.length === 0) {
      announce("Não há horários disponíveis para este dia.")
      return
    }
    const kept = previousBarber
      ? withTimes.find((barber) => barber.id === previousBarber.id)
      : undefined
    if (kept) {
      const count = getBarberTimeList(loaded, dayKey, kept.id).length
      setSelectedBarberId(kept.id)
      announce(
        `Dia atualizado. ${formatAvailableTimes(count)} com ${kept.name}.`,
      )
      return
    }
    const lost = previousBarber
      ? `${previousBarber.name} não tem horários neste dia. `
      : ""
    if (withTimes.length === 1) {
      const only = withTimes[0]
      const count = getBarberTimeList(loaded, dayKey, only.id).length
      setSelectedBarberId(only.id)
      announce(
        `${lost}${only.name} selecionado automaticamente. ${formatAvailableTimes(count)}.`,
      )
      return
    }
    announce(
      `${lost}${withTimes.length} barbeiros com horários em ${getDayLabel(day)}. Escolha um barbeiro.`,
    )
  }

  const handleDateSelect = async (date: Date | undefined) => {
    pendingBarberRef.current = selectedBarber
      ? { id: selectedBarber.id, name: selectedBarber.name }
      : date
        ? pendingBarberRef.current
        : undefined
    setSelectedTime(undefined)
    setSelectedBarberId(undefined)
    const loaded = await selectDay(date)
    if (date) applyLoadedDay(loaded, date)
  }

  const handleRetryLoadTimes = async () => {
    if (!selectedDay) return
    const day = selectedDay
    barberListRef.current?.focus()
    const loaded = await retry()
    applyLoadedDay(loaded, day)
  }

  const handleTimeSelect = (time: string) => {
    setSelectedTime(time)
  }

  const handleBarberSelect = (barberId: string) => {
    if (barberId === selectedBarberId) return
    const barber = barbers.find((item) => item.id === barberId)
    if (!barber || !barber.hasTimes) return
    const times = getTimesForBarber(barber.id)
    pendingBarberRef.current = undefined
    setSelectedBarberId(barber.id)
    if (!selectedTime) {
      announce(
        `${barber.name} selecionado. ${formatAvailableTimes(times.length)}.`,
      )
      return
    }
    if (times.includes(selectedTime)) {
      announce(
        `${barber.name} selecionado. O horário ${selectedTime} continua livre.`,
      )
      return
    }
    setSelectedTime(undefined)
    announce(
      `O horário ${selectedTime} não está livre com ${barber.name}. Escolha outro.`,
    )
  }

  const handleUnavailableBarber = (barber: { name: string }) => {
    announce(`${barber.name} não tem horários neste dia.`)
  }

  const handleCreateBooking = async () => {
    if (
      !selectedDate ||
      !selectedDay ||
      !selectedBarber ||
      isSubmittingRef.current
    )
      return
    isSubmittingRef.current = true
    const daySnapshot = selectedDay
    clearStatusMessage()
    setIsSubmitting(true)
    try {
      const result = await createBooking({
        serviceId: service.id,
        barberId: selectedBarber.id,
        date: selectedDate,
      })
      if ("error" in result) {
        toast.error(result.error)
        if (result.code === BOOKING_ERROR_CODES.EMAIL_NOT_VERIFIED) {
          handleBookingSheetOpenChange()
          setVerifyDialogIsOpen(true)
          router.refresh()
          return
        }
        if (result.code === BOOKING_ERROR_CODES.SERVICE_UNAVAILABLE) {
          handleBookingSheetOpenChange()
          router.refresh()
          return
        }
        if (result.code === BOOKING_ERROR_CODES.BARBER_UNAVAILABLE) {
          if (!isSelectedDay(daySnapshot)) return
          setSelectedBarberId(undefined)
          setSelectedTime(undefined)
          const loaded = await reloadTimes(daySnapshot)
          if (!isSelectedDay(daySnapshot)) return
          barberListRef.current?.focus()
          if (loaded && loaded.barbers.length > 0) {
            announce("Barbeiros atualizados. Escolha um barbeiro.")
          }
          return
        }
        if (!RELOAD_TIMES_CODES.includes(result.code)) return
        if (
          result.code === BOOKING_ERROR_CODES.OUTSIDE_BOOKING_WINDOW ||
          result.code === BOOKING_ERROR_CODES.CLOSED_DAY
        ) {
          router.refresh()
        }
        if (!isSelectedDay(daySnapshot)) return
        const barberSnapshot = selectedBarber
        setSelectedTime(undefined)
        const loaded = await reloadTimes(daySnapshot)
        if (!isSelectedDay(daySnapshot)) return
        if (!loaded || loaded.barbers.length === 0 || !barberSnapshot) {
          setSelectedBarberId(undefined)
          barberListRef.current?.focus()
          return
        }
        const dayKey = getDayKey(daySnapshot)
        const stillListed = loaded.barbers.some(
          (barber) => barber.id === barberSnapshot.id,
        )
        const count = stillListed
          ? getBarberTimeList(loaded, dayKey, barberSnapshot.id).length
          : 0
        if (count > 0) {
          announce(
            `Horários atualizados. ${formatAvailableTimes(count)} com ${barberSnapshot.name}.`,
          )
          timeListRef.current?.focus()
          return
        }
        setSelectedBarberId(undefined)
        const anyWithTimes = loaded.barbers.some(
          (barber) => getBarberTimeList(loaded, dayKey, barber.id).length > 0,
        )
        announce(
          anyWithTimes
            ? `${barberSnapshot.name} ficou sem horários neste dia. Escolha outro barbeiro.`
            : "Horários atualizados. Não há horários disponíveis para este dia.",
        )
        barberListRef.current?.focus()
        return
      }
      handleBookingSheetOpenChange()
      toast.success("Reserva concluída!", {
        action: {
          label: "Ver agendamentos",
          onClick: () => router.push("/bookings"),
        },
      })
    } catch (error) {
      console.error(error)
      toast.error(BOOKING_MESSAGES.UNKNOWN)
    } finally {
      isSubmittingRef.current = false
      setIsSubmitting(false)
    }
  }

  const barbershopToday = barbershopDayToLocalDate(getBarbershopNow().day)
  const closedWeekdays = WEEKDAY_NAMES.flatMap((_, weekday) =>
    openWeekdays.includes(weekday) ? [] : [weekday],
  )
  const allWeekdaysClosed = closedWeekdays.length === WEEKDAY_NAMES.length
  const closedDaysHint = formatClosedDaysHint(closedWeekdays)
  const closedDates = closedDays.map(barbershopDayToLocalDate)
  const lastBookingDay = getBookingWindowLastDay(
    getBarbershopNow().day,
    bookingWindowDays,
  )
  const lastBookingDate = barbershopDayToLocalDate(lastBookingDay)

  return (
    <>
      <Card>
        <CardContent className="flex items-stretch gap-3">
          <div className="relative max-h-27.5 min-h-27.5 max-w-27.5 min-w-27.5 shrink-0">
            <ServiceImage
              imageUrl={service.imageUrl}
              alt={service.name}
              sizes="110px"
              className="size-full rounded-lg"
            />
          </div>

          <div className="flex max-h-27.5 min-w-0 flex-1 flex-col gap-2">
            <h3 className="text-sm font-semibold">{service.name}</h3>
            <p className="text-sm text-gray-400">{service.description}</p>

            <div className="mt-auto flex items-center justify-between gap-2">
              <p className="text-primary text-sm font-bold">
                {formatPrice(service.price)}
              </p>

              <Sheet
                open={bookingSheetIsOpen}
                onOpenChange={handleSheetOpenChange}
              >
                <Button
                  ref={bookingButtonRef}
                  variant="secondary"
                  size="sm"
                  onClick={handleBookingClick}
                  aria-busy={sessionIsLoading}
                  aria-disabled={sessionIsLoading}
                  className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
                >
                  Reservar
                </Button>

                <SheetContent
                  className="flex flex-col overflow-hidden"
                  onCloseAutoFocus={returnFocusToBookingButton}
                >
                  <SheetHeader>
                    <SheetTitle className="text-center text-2xl font-semibold">
                      Fazer Reserva
                    </SheetTitle>
                    <SheetDescription className="sr-only">
                      Escolha o dia, o barbeiro e o horário do serviço.
                    </SheetDescription>
                  </SheetHeader>

                  <div className="scrollbar-none flex-1 overflow-x-hidden overflow-y-auto">
                    <div className="border-b border-solid px-2 max-sm:px-1">
                      <Calendar
                        variant="booking"
                        mode="single"
                        classNames={{
                          month_grid:
                            "block w-full [&>tbody]:block [&>thead]:block",
                        }}
                        locale={ptBR}
                        selected={selectedDay}
                        onSelect={handleDateSelect}
                        today={barbershopToday}
                        endMonth={lastBookingDate}
                        disabled={[
                          { before: barbershopToday },
                          { after: lastBookingDate },
                          ...(closedWeekdays.length > 0
                            ? [{ dayOfWeek: closedWeekdays }]
                            : []),
                          ...closedDates,
                        ]}
                      />
                      {closedDaysHint && (
                        <p
                          className={cn(
                            "text-muted-foreground px-2 pb-3 text-xs",
                            allWeekdaysClosed && "text-foreground",
                          )}
                        >
                          {closedDaysHint}
                        </p>
                      )}
                    </div>

                    {selectedDay && (
                      <BookingBarberPicker
                        ref={barberListRef}
                        barbers={barbers}
                        selectedBarberId={selectedBarberId}
                        dayLabel={getDayLabel(selectedDay)}
                        isLoading={isLoadingTimes}
                        hasError={loadError}
                        noBarbers={noBarbers}
                        closed={closed}
                        disabled={isSubmitting || isLoadingTimes}
                        onSelectBarber={handleBarberSelect}
                        onUnavailableBarber={handleUnavailableBarber}
                        onRetry={handleRetryLoadTimes}
                      />
                    )}

                    {selectedDay &&
                      !loadError &&
                      barbers.length > 0 &&
                      (selectedBarber ? (
                        <BookingTimeSlots
                          ref={timeListRef}
                          barberName={selectedBarber.name}
                          times={barberTimes}
                          selectedTime={selectedTime}
                          isLoading={isLoadingTimes}
                          disabled={isSubmitting || isLoadingTimes}
                          onSelectTime={handleTimeSelect}
                        />
                      ) : (
                        <p
                          className={cn(
                            "border-b border-solid px-2 py-3 text-xs",
                            allBarbersWithoutTimes
                              ? "text-foreground"
                              : "text-muted-foreground",
                          )}
                        >
                          {allBarbersWithoutTimes
                            ? "Não há horários disponíveis para este dia"
                            : "Escolha um barbeiro para ver os horários."}
                        </p>
                      ))}

                    {selectedDate && selectedBarber && (
                      <div className="mt-6 p-5">
                        <BookingSummary
                          barbershop={barbershop}
                          service={service}
                          selectedDate={selectedDate}
                          barberName={selectedBarber.name}
                          durationMinutes={service.durationMinutes}
                        />
                      </div>
                    )}

                    <p role="status" aria-live="polite" className="sr-only">
                      {statusMessage}
                    </p>

                    {selectedDay && selectedTime && selectedBarber && (
                      <SheetFooter className="mb-2 px-5">
                        <Button
                          onClick={handleCreateBooking}
                          aria-busy={isSubmitting}
                          aria-disabled={isSubmitting}
                          className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
                        >
                          {isSubmitting ? (
                            <>
                              <Loader2Icon
                                className="animate-spin"
                                aria-hidden
                              />
                              Confirmando...
                            </>
                          ) : (
                            "Confirmar"
                          )}
                        </Button>
                      </SheetFooter>
                    )}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog
        open={signInDialogIsOpen}
        onOpenChange={(open) => setSignInDialogIsOpen(open)}
      >
        <DialogContent
          className="max-h-[90dvh] w-[90%] overflow-y-auto"
          onCloseAutoFocus={returnFocusToBookingButton}
        >
          <SignInDialog onSuccess={() => setSignInDialogIsOpen(false)} />
        </DialogContent>
      </Dialog>

      <Dialog open={verifyDialogIsOpen} onOpenChange={setVerifyDialogIsOpen}>
        <DialogContent
          className="max-h-[90dvh] w-[90%] overflow-y-auto"
          onCloseAutoFocus={returnFocusToBookingButton}
        >
          <DialogHeader className="items-center text-center">
            <span
              className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full"
              aria-hidden
            >
              <MailWarningIcon className="size-6" />
            </span>
            <DialogTitle className="text-lg">Confirme seu e-mail</DialogTitle>
            <DialogDescription>
              Enviamos um link de confirmação para seu e-mail. Confirme para
              fazer reservas.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <ResendVerificationButton
              variant="default"
              size="default"
              className="w-full"
              onAlreadyVerified={() => setVerifyDialogIsOpen(false)}
            />
            <DialogClose asChild>
              <Button variant="ghost" className="w-full">
                Agora não
              </Button>
            </DialogClose>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default ServiceItem
