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
import BookingSummary from "./booking-summary"
import BookingTimeSlots from "./booking-time-slots"
import useDayBookings from "../_hooks/use-day-bookings"
import { useRouter } from "next/navigation"
import {
  barbershopDateTimeToDate,
  barbershopDayToLocalDate,
  getBarbershopNow,
} from "../_lib/booking-schedule"
import { getFreeBarbersAt } from "../_lib/booking-barbers"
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
}

const RELOAD_BARBERS_CODES: BookingErrorCode[] = [
  BOOKING_ERROR_CODES.SLOT_TAKEN,
  BOOKING_ERROR_CODES.BARBER_UNAVAILABLE,
]

const RELOAD_TIMES_CODES: BookingErrorCode[] = [
  BOOKING_ERROR_CODES.PAST_DATE,
  BOOKING_ERROR_CODES.OUTSIDE_SCHEDULE,
]

const ServiceItem = ({
  service,
  barbershop,
  emailVerificationRequired,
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
    timeList,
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
    getFreeBarbers,
    noBarbers,
  } = useDayBookings({ serviceId: service.id })
  const bookingButtonRef = useRef<HTMLButtonElement>(null)
  const returnFocusToBookingButton = (event: Event) => {
    event.preventDefault()
    bookingButtonRef.current?.focus()
  }
  const timeListRef = useRef<HTMLDivElement>(null)
  const barberListRef = useRef<HTMLDivElement>(null)
  const isSubmittingRef = useRef(false)

  const selectedDate = useMemo(() => {
    if (!selectedDay || !selectedTime) return
    return barbershopDateTimeToDate(
      format(selectedDay, "yyyy-MM-dd"),
      selectedTime,
    )
  }, [selectedDay, selectedTime])

  const freeBarbers = selectedTime ? getFreeBarbers(selectedTime) : []
  const selectedBarber = freeBarbers.find(
    (barber) => barber.id === selectedBarberId,
  )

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
    setBookingSheetIsOpen(false)
  }

  const handleSheetOpenChange = () => {
    if (isSubmitting) return
    handleBookingSheetOpenChange()
  }

  const handleDateSelect = (date: Date | undefined) => {
    setSelectedTime(undefined)
    setSelectedBarberId(undefined)
    selectDay(date)
  }

  const handleRetryLoadTimes = () => {
    if (!selectedDay) return
    timeListRef.current?.focus()
    retry()
  }

  const handleTimeSelect = (time: string) => {
    setSelectedTime(time)
    const free = getFreeBarbers(time)
    if (free.length === 1) {
      setSelectedBarberId(free[0].id)
      announce(`${free[0].name} selecionado automaticamente às ${time}.`)
      return
    }
    setSelectedBarberId(undefined)
    announce(`${free.length} barbeiros disponíveis às ${time}. Escolha um.`)
  }

  const handleBarberSelect = (barberId: string) => {
    if (barberId === selectedBarberId) return
    const barber = freeBarbers.find((item) => item.id === barberId)
    if (!barber) return
    setSelectedBarberId(barberId)
    announce(`${barber.name} selecionado às ${selectedTime}.`)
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
        if (RELOAD_BARBERS_CODES.includes(result.code)) {
          if (!isSelectedDay(daySnapshot)) return
          const timeSnapshot = selectedTime
          setSelectedBarberId(undefined)
          const loaded = await reloadTimes(daySnapshot)
          if (!isSelectedDay(daySnapshot)) return
          const stillFree =
            loaded && timeSnapshot ? getFreeBarbersAt(loaded, timeSnapshot) : []
          if (stillFree.length > 0) {
            announce(
              stillFree.length === 1
                ? `Barbeiros atualizados. 1 barbeiro disponível às ${timeSnapshot}.`
                : `Barbeiros atualizados. ${stillFree.length} barbeiros disponíveis às ${timeSnapshot}.`,
            )
            barberListRef.current?.focus()
            return
          }
          setSelectedTime(undefined)
          timeListRef.current?.focus()
          return
        }
        if (!RELOAD_TIMES_CODES.includes(result.code)) return
        if (!isSelectedDay(daySnapshot)) return
        setSelectedTime(undefined)
        setSelectedBarberId(undefined)
        timeListRef.current?.focus()
        void reloadTimes(daySnapshot)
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
                {Intl.NumberFormat("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                }).format(service.price)}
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
                      Escolha o dia e o horário do serviço.
                    </SheetDescription>
                  </SheetHeader>

                  <div className="scrollbar-none flex-1 overflow-x-hidden overflow-y-auto">
                    <div className="border-b border-solid px-2 max-sm:px-1">
                      <Calendar
                        variant="booking"
                        mode="single"
                        locale={ptBR}
                        selected={selectedDay}
                        onSelect={handleDateSelect}
                        today={barbershopToday}
                        disabled={{ before: barbershopToday }}
                      />
                    </div>

                    {selectedDay && (
                      <BookingTimeSlots
                        ref={timeListRef}
                        times={timeList}
                        selectedTime={selectedTime}
                        isLoading={isLoadingTimes}
                        hasError={loadError}
                        noBarbers={noBarbers}
                        disabled={isSubmitting}
                        onSelectTime={handleTimeSelect}
                        onRetry={handleRetryLoadTimes}
                      />
                    )}

                    {selectedTime && !noBarbers && (
                      <BookingBarberPicker
                        ref={barberListRef}
                        barbers={freeBarbers}
                        selectedBarberId={selectedBarberId}
                        time={selectedTime}
                        disabled={isSubmitting}
                        onSelectBarber={handleBarberSelect}
                      />
                    )}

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
