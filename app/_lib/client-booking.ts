import type { Prisma } from "@prisma/client"

export interface ClientBooking {
  id: string
  date: Date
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
