import type { Prisma } from "@prisma/client"
import { getCancellationDeadline } from "./booking-schedule"

export interface ClientBooking {
  id: string
  date: Date
  cancelDeadline: Date
  hasCancelDeadline: boolean
  barberName: string | null
  service: {
    name: string
    imageUrl: string | null
    price: number
  }
  barbershop: {
    name: string
    address: string
    imageUrl: string
    phones: string[]
  }
}

export const clientBookingInclude = {
  barber: { select: { name: true } },
  service: { include: { barbershop: true } },
} satisfies Prisma.BookingInclude

type ClientBookingRow = Prisma.BookingGetPayload<{
  include: typeof clientBookingInclude
}>

export const toClientBooking = (booking: ClientBookingRow): ClientBooking => ({
  id: booking.id,
  date: booking.date,
  cancelDeadline: getCancellationDeadline(
    booking.date,
    booking.service.barbershop.cancellationDeadlineMinutes,
  ),
  hasCancelDeadline: booking.service.barbershop.cancellationDeadlineMinutes > 0,
  barberName: booking.barber?.name ?? null,
  service: {
    name: booking.service.name,
    imageUrl: booking.service.imageUrl,
    price: booking.service.price.toNumber(),
  },
  barbershop: {
    name: booking.service.barbershop.name,
    address: booking.service.barbershop.address,
    imageUrl: booking.service.barbershop.imageUrl,
    phones: booking.service.barbershop.phones,
  },
})
