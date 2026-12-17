"use server"

import { revalidatePath } from "next/cache"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { db } from "../_lib/prisma"
import { authOptions } from "../_lib/auth"
import { bookableBarberWhere } from "../_lib/bookable-barbers"
import { isWithinBookingSchedule } from "../_lib/booking-schedule"
import {
  isServiceNotFoundError,
  isSlotTakenError,
} from "../_lib/booking-errors"
import {
  BOOKING_ERROR_CODES,
  BOOKING_MESSAGES,
  BookingErrorCode,
} from "../_constants/booking"

const createBookingSchema = z.object({
  serviceId: z.uuid(),
  barberId: z.string().min(1),
  date: z.date(),
})

type CreateBookingResult =
  | { error: string; code: BookingErrorCode }
  | { success: true }

const fail = (code: BookingErrorCode): CreateBookingResult => ({
  error: BOOKING_MESSAGES[code],
  code,
})

export const createBooking = async (
  input: unknown,
): Promise<CreateBookingResult> => {
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id
  if (!userId) {
    return fail(BOOKING_ERROR_CODES.UNAUTHENTICATED)
  }

  try {
    const unverified = await db.user.count({
      where: { id: userId, password: { not: null }, emailVerified: null },
    })
    if (unverified > 0) {
      return fail(BOOKING_ERROR_CODES.EMAIL_NOT_VERIFIED)
    }
  } catch (error) {
    console.error("createBooking verification check failed", error)
    return fail(BOOKING_ERROR_CODES.UNKNOWN)
  }

  const parsed = createBookingSchema.safeParse(input)
  if (!parsed.success) {
    return fail(BOOKING_ERROR_CODES.INVALID_INPUT)
  }
  const { serviceId, barberId, date } = parsed.data

  if (date.getTime() <= Date.now()) {
    return fail(BOOKING_ERROR_CODES.PAST_DATE)
  }

  if (!isWithinBookingSchedule(date)) {
    return fail(BOOKING_ERROR_CODES.OUTSIDE_SCHEDULE)
  }

  try {
    const failure = await db.$transaction(
      async (tx): Promise<BookingErrorCode | null> => {
        await tx.$queryRaw`SELECT 1 FROM "BarbershopService" WHERE "id" = ${serviceId} FOR SHARE`
        const service = await tx.barbershopService.findUnique({
          where: { id: serviceId },
          select: {
            barbershopId: true,
            price: true,
            active: true,
            durationMinutes: true,
            barbershop: { select: { slotIntervalMinutes: true } },
          },
        })
        if (!service) return BOOKING_ERROR_CODES.SERVICE_NOT_FOUND
        if (!service.active) return BOOKING_ERROR_CODES.SERVICE_UNAVAILABLE
        await tx.$queryRaw`SELECT 1 FROM "BarbershopMember" WHERE "userId" = ${barberId} AND "barbershopId" = ${service.barbershopId} FOR SHARE`
        const eligible = await tx.barbershopMember.count({
          where: {
            userId: barberId,
            ...bookableBarberWhere(service.barbershopId),
          },
        })
        if (eligible === 0) return BOOKING_ERROR_CODES.BARBER_UNAVAILABLE
        await tx.booking.create({
          data: {
            serviceId,
            barberId,
            barbershopId: service.barbershopId,
            date,
            userId,
            priceAtBooking: service.price,
            durationAtBooking: service.durationMinutes,
            bufferAtBooking: service.barbershop.slotIntervalMinutes,
          },
          select: { id: true },
        })
        return null
      },
    )
    if (failure) return fail(failure)
  } catch (error) {
    if (isSlotTakenError(error)) {
      return fail(BOOKING_ERROR_CODES.SLOT_TAKEN)
    }
    if (isServiceNotFoundError(error)) {
      return fail(BOOKING_ERROR_CODES.SERVICE_NOT_FOUND)
    }
    console.error("createBooking failed", error)
    return fail(BOOKING_ERROR_CODES.UNKNOWN)
  }

  revalidatePath("/")
  revalidatePath("/bookings")
  return { success: true }
}
