"use client"

import { Avatar, AvatarImage } from "./ui/avatar"
import { Badge } from "./ui/badge"
import { Card, CardContent } from "./ui/card"
import { format, isFuture } from "date-fns"
import { ptBR } from "date-fns/locale"
import {
  barbershopDayToLocalDate,
  getBarbershopDay,
  getBarbershopTime,
} from "../_lib/booking-schedule"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet"
import Image from "next/image"
import PhoneItem from "./phone-item"
import { Button } from "./ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./ui/alert-dialog"
import { deleteBooking } from "../_actions/delete-booking"
import { toast } from "sonner"
import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  CANCEL_BOOKING_ERROR_CODES,
  NO_BARBER_LABEL,
  CANCEL_BOOKING_MESSAGES,
} from "../_constants/booking"
import BookingCancelDeadlineNote from "./booking-cancel-deadline-note"
import BookingSummary from "./booking-summary"
import type { ClientBooking } from "../_lib/client-booking"

interface BookingItemProps {
  booking: ClientBooking
}

const BookingItem = ({ booking }: BookingItemProps) => {
  const router = useRouter()
  const [isSheetOpen, setIsSheetOpen] = useState(false)

  const { barbershop } = booking
  const barbershopDay = barbershopDayToLocalDate(getBarbershopDay(booking.date))
  const isConfirmed = isFuture(booking.date)
  const barberName = booking.barberName?.trim() || NO_BARBER_LABEL
  const isDeadlineOpen =
    !booking.hasCancelDeadline || isFuture(booking.cancelDeadline)
  const canCancel = isConfirmed && isDeadlineOpen
  const showDeadlineNote = isConfirmed && booking.hasCancelDeadline
  const deadlineNoteId = `cancel-deadline-${booking.id}`
  const handleCancelBooking = async () => {
    try {
      const result = await deleteBooking(booking.id)
      if (result.ok) {
        setIsSheetOpen(false)
        toast.success(CANCEL_BOOKING_MESSAGES.SUCCESS)
        return
      }
      if (result.code === CANCEL_BOOKING_ERROR_CODES.NOT_FOUND) {
        setIsSheetOpen(false)
        toast.info(CANCEL_BOOKING_MESSAGES.NOT_FOUND)
        return
      }
      toast.error(CANCEL_BOOKING_MESSAGES[result.code])
      if (result.code === CANCEL_BOOKING_ERROR_CODES.CANCEL_DEADLINE_PASSED) {
        router.refresh()
      }
    } catch (error) {
      console.error(error)
      toast.error(CANCEL_BOOKING_MESSAGES.UNKNOWN)
      router.refresh()
    }
  }

  const handleSheetOpenChange = (isOpen: boolean) => {
    setIsSheetOpen(isOpen)
  }

  return (
    <Sheet open={isSheetOpen} onOpenChange={handleSheetOpenChange}>
      <SheetTrigger className="w-full">
        <Card className="w-full">
          <CardContent className="flex justify-between p-0">
            {/* ESQUERDA */}
            <div className="flex min-w-0 flex-1 flex-col gap-2 py-4 pr-3 pl-5 text-left">
              <Badge
                className="w-fit"
                variant={isConfirmed ? "default" : "secondary"}
              >
                {isConfirmed ? "Confirmado" : "Concluído"}
              </Badge>
              <h3 className="truncate font-semibold">{booking.service.name}</h3>

              <div className="flex items-center gap-2">
                <Avatar className="h-6 w-6">
                  <AvatarImage src={booking.service.imageUrl ?? undefined} />
                </Avatar>
                <p className="min-w-0 truncate text-sm">{barbershop.name}</p>
              </div>
              <p className="text-muted-foreground text-xs">
                Barbeiro: {barberName}
              </p>
            </div>

            {/* DIREITA */}
            <div className="flex shrink-0 flex-col justify-center border-l-3 border-solid px-5 text-center">
              <p className="text-sm capitalize">
                {format(barbershopDay, "MMMM", { locale: ptBR })}
              </p>
              <p className="text-2xl">
                {" "}
                {format(barbershopDay, "dd", { locale: ptBR })}
              </p>
              <p className="text-sm"> {getBarbershopTime(booking.date)}</p>
            </div>
          </CardContent>
        </Card>
      </SheetTrigger>

      <SheetContent>
        <SheetHeader>
          <SheetTitle className="text-left">Informações da Reserva</SheetTitle>
        </SheetHeader>

        <div className="relative flex h-45 w-full items-end">
          <Image
            alt={`Mapa da barbearia ${barbershop.name}`}
            src="/map.png"
            fill
            className="rounded-xl object-cover p-2"
          />

          <Card className="z-50 mx-5 mb-5 w-full">
            <CardContent className="flex items-center gap-3 px-5 py-3">
              <Avatar>
                <AvatarImage src={barbershop.imageUrl} />
              </Avatar>
              <div>
                <h3 className="font-bold">{barbershop.name}</h3>
                <p className="text-xs">{barbershop.address}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="p-4">
          <Badge
            className="w-fit"
            variant={isConfirmed ? "default" : "secondary"}
          >
            {isConfirmed ? "Confirmado" : "Concluído"}
          </Badge>

          <div className="mt-6 mb-3">
            <BookingSummary
              barbershop={barbershop}
              service={{
                name: booking.service.name,
                price: booking.service.price,
              }}
              selectedDate={booking.date}
              barberName={barberName}
            />
          </div>

          <div className="space-y-3">
            {barbershop.phones.map((phone, index) => (
              <PhoneItem key={`${phone}-${index}`} phone={phone} />
            ))}
          </div>
        </div>

        <SheetFooter>
          <div className="flex flex-col items-center gap-3">
            {showDeadlineNote && (
              <BookingCancelDeadlineNote
                id={deadlineNoteId}
                deadline={booking.cancelDeadline}
                expired={!isDeadlineOpen}
              />
            )}
            <SheetClose asChild>
              <Button variant="outline" className="w-full">
                Voltar
              </Button>
            </SheetClose>

            {canCancel && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="destructive"
                    className="w-full text-white"
                    aria-describedby={
                      showDeadlineNote ? deadlineNoteId : undefined
                    }
                  >
                    Cancelar reserva
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      Confirmar cancelamento de reserva?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      Após essa ação ser executada não poderá ser revertida
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Voltar</AlertDialogCancel>
                    <AlertDialogAction asChild>
                      <Button
                        className="text-white"
                        variant="destructive"
                        onClick={handleCancelBooking}
                      >
                        Confirmar
                      </Button>
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

export default BookingItem
