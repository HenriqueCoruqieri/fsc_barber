"use server"

import { revalidatePath } from "next/cache"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { db } from "../_lib/prisma"
import { authOptions } from "../_lib/auth"
import { bookableBarberWhere } from "../_lib/bookable-barbers"
import { findBarberBlocksForDay } from "../_lib/barber-time-blocks"
import { findClosureForDay } from "../_lib/barbershop-closures"
import { overlaps } from "../_lib/booking-barbers"
import {
  getBarbershopDay,
  getBarbershopTime,
  toMinutes,
  getBookingRuleFailure,
  getEffectiveDayHours,
  getBarbershopWeekday,
  isWithinBookingSchedule,
} from "../_lib/booking-schedule"
import {
  isServiceNotFoundError,
  isSlotTakenError,
} from "../_lib/booking-errors"
import {
  BOOKING_ERROR_CODES,
  BOOKING_MESSAGES,
  BookingErrorCode,
  MAX_BOOKING_OCCUPANCY_MINUTES,
} from "../_constants/booking"

const MINUTE_MS = 60 * 1000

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
            barbershop: {
              select: {
                slotIntervalMinutes: true,
                minBookingLeadMinutes: true,
                bookingWindowDays: true,
              },
            },
          },
        })
        if (!service) return BOOKING_ERROR_CODES.SERVICE_NOT_FOUND
        if (!service.active) return BOOKING_ERROR_CODES.SERVICE_UNAVAILABLE
        const ruleFailure = getBookingRuleFailure(date, service.barbershop)
        if (ruleFailure) return ruleFailure
        await tx.$queryRaw`SELECT 1 FROM "BarbershopMember" WHERE "userId" = ${barberId} AND "barbershopId" = ${service.barbershopId} FOR UPDATE`
        const eligibleMember = await tx.barbershopMember.findFirst({
          where: {
            userId: barberId,
            ...bookableBarberWhere(service.barbershopId, serviceId),
          },
          select: { id: true },
        })
        if (!eligibleMember) return BOOKING_ERROR_CODES.BARBER_UNAVAILABLE
        const day = getBarbershopDay(date)
        const [openingHour, closure] = await Promise.all([
          tx.barbershopOpeningHour.findUnique({
            where: {
              barbershopId_weekday: {
                barbershopId: service.barbershopId,
                weekday: getBarbershopWeekday(day),
              },
            },
            select: { opensAt: true, closesAt: true },
          }),
          findClosureForDay(tx, service.barbershopId, day),
        ])
        if (
          closure &&
          (closure.opensAt === null || closure.closesAt === null)
        ) {
          return BOOKING_ERROR_CODES.CLOSED_DAY
        }
        const withinSchedule = isWithinBookingSchedule(date, {
          ...getEffectiveDayHours(openingHour, closure),
          intervalMinutes: service.barbershop.slotIntervalMinutes,
          durationMinutes: service.durationMinutes,
        })
        if (!withinSchedule) {
          return BOOKING_ERROR_CODES.OUTSIDE_SCHEDULE
        }
        const startMinute = toMinutes(getBarbershopTime(date))
        const endMinute = startMinute + service.durationMinutes
        const blocks = await findBarberBlocksForDay(tx, eligibleMember.id, day)
        const blocked = blocks.some((block) =>
          overlaps(startMinute, endMinute, block.startMinute, block.endMinute),
        )
        if (blocked) return BOOKING_ERROR_CODES.BARBER_BLOCKED
        const startMs = date.getTime()
        const endMs = startMs + service.durationMinutes * MINUTE_MS
        const candidates = await tx.booking.findMany({
          where: {
            barberId,
            date: {
              gte: new Date(
                startMs - MAX_BOOKING_OCCUPANCY_MINUTES * MINUTE_MS,
              ),
              lt: new Date(endMs),
            },
          },
          select: { date: true, durationAtBooking: true },
        })
        const conflict = candidates.some((existing) => {
          const existingStart = existing.date.getTime()
          const existingEnd =
            existingStart + existing.durationAtBooking * MINUTE_MS
          return overlaps(startMs, endMs, existingStart, existingEnd)
        })
        if (conflict) return BOOKING_ERROR_CODES.SLOT_TAKEN
        await tx.booking.create({
          data: {
            serviceId,
            barberId,
            barbershopId: service.barbershopId,
            date,
            userId,
            priceAtBooking: service.price,
            durationAtBooking: service.durationMinutes,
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
