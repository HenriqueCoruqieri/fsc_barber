"use server"

import { revalidatePath } from "next/cache"
import { getServerSession } from "next-auth"
import type { Prisma } from "@prisma/client"
import { z } from "zod"
import { db } from "../_lib/prisma"
import { authOptions } from "../_lib/auth"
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
  const { serviceId, date } = parsed.data

  if (date.getTime() <= Date.now()) {
    return fail(BOOKING_ERROR_CODES.PAST_DATE)
  }

  if (!isWithinBookingSchedule(date)) {
    return fail(BOOKING_ERROR_CODES.OUTSIDE_SCHEDULE)
  }

  let barbershopId: string
  let priceAtBooking: Prisma.Decimal
  try {
    const service = await db.barbershopService.findUnique({
      where: { id: serviceId },
      select: { barbershopId: true, price: true },
    })
    if (!service) {
      return fail(BOOKING_ERROR_CODES.SERVICE_NOT_FOUND)
    }
    barbershopId = service.barbershopId
    priceAtBooking = service.price
  } catch (error) {
    console.error("createBooking service lookup failed", error)
    return fail(BOOKING_ERROR_CODES.UNKNOWN)
  }

  try {
    await db.booking.create({
      data: { serviceId, barbershopId, date, userId, priceAtBooking },
      select: { id: true },
    })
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
