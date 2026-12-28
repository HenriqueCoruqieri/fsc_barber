"use server"

import { revalidatePath } from "next/cache"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { authOptions } from "../_lib/auth"
import { db } from "../_lib/prisma"
import {
  canClientCancel,
  getClientCancelCutoff,
} from "../_lib/booking-schedule"
import {
  CANCEL_BOOKING_ERROR_CODES,
  CancelBookingErrorCode,
} from "../_constants/booking"

const bookingIdSchema = z.uuid("Reserva inválida")

type DeleteBookingResult =
  | { ok: true }
  | { ok: false; code: CancelBookingErrorCode }

export const deleteBooking = async (
  bookingId: string,
): Promise<DeleteBookingResult> => {
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id
  if (!userId) {
    return { ok: false, code: CANCEL_BOOKING_ERROR_CODES.UNAUTHENTICATED }
  }

  const parsed = bookingIdSchema.safeParse(bookingId)
  if (!parsed.success) {
    return { ok: false, code: CANCEL_BOOKING_ERROR_CODES.INVALID }
  }

  const booking = await db.booking.findFirst({
    where: { id: parsed.data, userId },
    select: {
      date: true,
      barbershop: { select: { cancellationDeadlineMinutes: true } },
    },
  })
  if (!booking) {
    revalidatePath("/")
    revalidatePath("/bookings")
    return { ok: false, code: CANCEL_BOOKING_ERROR_CODES.NOT_FOUND }
  }

  const now = new Date()
  const deadlineMinutes = booking.barbershop.cancellationDeadlineMinutes
  if (!canClientCancel(booking.date, deadlineMinutes, now)) {
    return {
      ok: false,
      code: CANCEL_BOOKING_ERROR_CODES.CANCEL_DEADLINE_PASSED,
    }
  }

  const { count } = await db.booking.deleteMany({
    where: {
      id: parsed.data,
      userId,
      date: { gt: getClientCancelCutoff(deadlineMinutes, now) },
    },
  })

  revalidatePath("/")
  revalidatePath("/bookings")
  if (count === 0) {
    const stillExists = await db.booking.count({
      where: { id: parsed.data, userId },
    })
    return {
      ok: false,
      code:
        stillExists > 0
          ? CANCEL_BOOKING_ERROR_CODES.CANCEL_DEADLINE_PASSED
          : CANCEL_BOOKING_ERROR_CODES.NOT_FOUND,
    }
  }

  return { ok: true }
}
