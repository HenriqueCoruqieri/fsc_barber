"use client"

import Image from "next/image"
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
import { format, isSameDay } from "date-fns"
import { Loader2Icon, MailWarningIcon } from "lucide-react"
import { Barbershop, Booking } from "@prisma/client"
import { createBooking } from "../_actions/create-booking"
import { useSession } from "next-auth/react"
import { toast } from "sonner"
import { getBookings } from "../_actions/get-bookings"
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
import BookingSummary from "./booking-summary"
import { useRouter } from "next/navigation"
import {
  barbershopDateTimeToDate,
  barbershopDayToLocalDate,
  getBarbershopNow,
  getBarbershopTime,
  getBookingTimeList,
} from "../_lib/booking-schedule"
import {
  BOOKING_ERROR_CODES,
  BOOKING_MESSAGES,
  BookingErrorCode,
} from "../_constants/booking"

export type ServiceItemService = {
  id: string
  name: string
  description: string
  imageUrl: string
  barbershopId: string
  price: number
}

interface ServiceItemProps {
  service: ServiceItemService
  barbershop: Pick<Barbershop, "name">
  emailVerificationRequired: boolean
}

interface GetTimeListProps {
  bookings: Pick<Booking, "date">[]
  selectedDay: Date
}

const TIME_LIST = getBookingTimeList()

const RELOAD_TIMES_CODES: BookingErrorCode[] = [
  BOOKING_ERROR_CODES.SLOT_TAKEN,
  BOOKING_ERROR_CODES.PAST_DATE,
  BOOKING_ERROR_CODES.OUTSIDE_SCHEDULE,
]

const LOAD_TIMES_ERROR_MESSAGE =
  "Não foi possível carregar os horários. Tente novamente."

const getTimeList = ({ bookings, selectedDay }: GetTimeListProps) => {
  const now = getBarbershopNow()
  const isTodayInBarbershop = format(selectedDay, "yyyy-MM-dd") === now.day

  return TIME_LIST.filter((time) => {
    if (isTodayInBarbershop && time <= now.time) {
      return false
    }

    return !bookings.some((booking) => getBarbershopTime(booking.date) === time)
  })
}

const ServiceItem = ({
  service,
  barbershop,
  emailVerificationRequired,
}: ServiceItemProps) => {
  const router = useRouter()
  const { data } = useSession()
  const [signInDialogIsOpen, setSignInDialogIsOpen] = useState(false)
  const [verifyDialogIsOpen, setVerifyDialogIsOpen] = useState(false)
  const [selectedDay, setSelectedDay] = useState<Date | undefined>(undefined)
  const [selectedTime, setSelectedTime] = useState<string | undefined>(
    undefined,
  )

  const [dayBookings, setDayBookings] = useState<Pick<Booking, "date">[]>([])
  const [bookingSheetIsOpen, setBookingSheetIsOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoadingTimes, setIsLoadingTimes] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [statusMessage, setStatusMessage] = useState("")
  const bookingButtonRef = useRef<HTMLButtonElement>(null)
  const returnFocusToBookingButton = (event: Event) => {
    event.preventDefault()
    bookingButtonRef.current?.focus()
  }
  const timeListRef = useRef<HTMLDivElement>(null)
  const selectedDayRef = useRef<Date | undefined>(undefined)
  const requestIdRef = useRef(0)

  const selectedDate = useMemo(() => {
    if (!selectedDay || !selectedTime) return
    return barbershopDateTimeToDate(
      format(selectedDay, "yyyy-MM-dd"),
      selectedTime,
    )
  }, [selectedDay, selectedTime])

  const handleBookingClick = () => {
    if (!data?.user) {
      return setSignInDialogIsOpen(true)
    }
    if (emailVerificationRequired) {
      return setVerifyDialogIsOpen(true)
    }
    return setBookingSheetIsOpen(true)
  }

  const handleBookingSheetOpenChange = () => {
    selectedDayRef.current = undefined
    requestIdRef.current += 1
    setIsLoadingTimes(false)
    setLoadError(false)
    setSelectedDay(undefined)
    setSelectedTime(undefined)
    setDayBookings([])
    setStatusMessage("")
    setBookingSheetIsOpen(false)
  }

  const handleSheetOpenChange = () => {
    if (isSubmitting) return
    handleBookingSheetOpenChange()
  }

  const loadDayBookingsWithLoading = async (day: Date) => {
    requestIdRef.current += 1
    const requestId = requestIdRef.current
    setLoadError(false)
    setIsLoadingTimes(true)
    try {
      const bookings = await getBookings({
        day: format(day, "yyyy-MM-dd"),
        serviceId: service.id,
      })
      if (requestId !== requestIdRef.current) return
      setDayBookings(bookings)
      setLoadError(false)
      return bookings
    } catch {
      if (requestId === requestIdRef.current) {
        setLoadError(true)
        setStatusMessage(LOAD_TIMES_ERROR_MESSAGE)
        toast.error(LOAD_TIMES_ERROR_MESSAGE)
      }
      return
    } finally {
      if (requestId === requestIdRef.current) setIsLoadingTimes(false)
    }
  }

  const handleDateSelect = (date: Date | undefined) => {
    selectedDayRef.current = date
    requestIdRef.current += 1
    setStatusMessage("")
    setSelectedDay(date)
    setSelectedTime(undefined)
    setDayBookings([])
    setLoadError(false)
    if (!date) {
      setIsLoadingTimes(false)
      return
    }
    void loadDayBookingsWithLoading(date)
  }

  const handleRetryLoadTimes = () => {
    const current = selectedDayRef.current
    if (!current) return
    setStatusMessage("")
    timeListRef.current?.focus()
    void loadDayBookingsWithLoading(current)
  }

  const handleTimeSelect = (time: string | undefined) => {
    setSelectedTime(time)
  }

  const reloadTimes = async (day: Date) => {
    const bookings = await loadDayBookingsWithLoading(day)
    if (!bookings) return
    const available = getTimeList({ bookings, selectedDay: day }).length
    if (available === 0) {
      setStatusMessage(
        "Horários atualizados. Não há horários disponíveis para este dia.",
      )
      return
    }
    setStatusMessage(
      available === 1
        ? "Horários atualizados. 1 horário disponível."
        : `Horários atualizados. ${available} horários disponíveis.`,
    )
  }

  const handleCreateBooking = async () => {
    if (!selectedDate || !selectedDay || isSubmitting) return
    const daySnapshot = selectedDay
    setStatusMessage("")
    setIsSubmitting(true)
    try {
      const result = await createBooking({
        serviceId: service.id,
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
        if (!RELOAD_TIMES_CODES.includes(result.code)) return
        const current = selectedDayRef.current
        if (!current || !isSameDay(current, daySnapshot)) return
        setSelectedTime(undefined)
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
      setIsSubmitting(false)
    }
  }

  const barbershopToday = barbershopDayToLocalDate(getBarbershopNow().day)

  const timeList = useMemo(() => {
    if (!selectedDay) return []
    return getTimeList({
      bookings: dayBookings,
      selectedDay,
    })
  }, [dayBookings, selectedDay])

  return (
    <>
      <Card>
        <CardContent className="flex items-stretch gap-3">
          <div className="relative max-h-27.5 min-h-27.5 max-w-27.5 min-w-27.5 shrink-0">
            <Image
              src={service.imageUrl}
              alt={service.name}
              fill
              className="rounded-lg object-cover"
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

                  <div className="flex-1 overflow-x-hidden overflow-y-auto [&::-webkit-scrollbar]:hidden">
                    <div className="border-b border-solid px-2">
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
                      <p className="text-muted-foreground mt-3 px-2 text-xs">
                        Horários disponíveis
                      </p>
                    )}

                    {selectedDay && (
                      <div
                        ref={timeListRef}
                        tabIndex={-1}
                        role="group"
                        aria-label="Horários disponíveis"
                        aria-busy={isLoadingTimes}
                        className="focus-visible:ring-ring mt-1 flex flex-nowrap gap-3 overflow-x-auto border-b border-solid p-2 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset [&::-webkit-scrollbar]:hidden"
                      >
                        {isLoadingTimes ? (
                          <p className="text-muted-foreground mb-3 flex items-center gap-2 text-xs">
                            <Loader2Icon
                              className="size-4 animate-spin"
                              aria-hidden
                            />
                            Carregando horários...
                          </p>
                        ) : loadError ? (
                          <div className="mb-3 flex w-full flex-col items-start gap-2">
                            <p className="text-destructive text-xs">
                              Não foi possível carregar os horários.
                            </p>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleRetryLoadTimes}
                            >
                              Tentar novamente
                            </Button>
                          </div>
                        ) : timeList.length > 0 ? (
                          timeList.map((time) => (
                            <Button
                              key={time}
                              variant={
                                selectedTime == time ? "default" : "outline"
                              }
                              aria-pressed={selectedTime == time}
                              disabled={isSubmitting}
                              className="mb-3 shrink-0 rounded-full whitespace-nowrap"
                              onClick={() => handleTimeSelect(time)}
                            >
                              {time}
                            </Button>
                          ))
                        ) : (
                          <p className="text-xs">
                            Não há horários disponíveis para este dia
                          </p>
                        )}
                      </div>
                    )}

                    {selectedDate && (
                      <div className="mt-6 p-5">
                        <BookingSummary
                          barbershop={barbershop}
                          service={service}
                          selectedDate={selectedDate}
                        />
                      </div>
                    )}

                    <p role="status" aria-live="polite" className="sr-only">
                      {statusMessage}
                    </p>

                    <SheetFooter className="mb-2 px-5">
                      <Button
                        onClick={handleCreateBooking}
                        disabled={!selectedDay || !selectedTime}
                        aria-busy={isSubmitting}
                        aria-disabled={isSubmitting}
                        className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2Icon className="animate-spin" aria-hidden />
                            Confirmando...
                          </>
                        ) : (
                          "Confirmar"
                        )}
                      </Button>
                    </SheetFooter>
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
