"use server"

import { revalidatePath } from "next/cache"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { authOptions } from "../_lib/auth"
import { db } from "../_lib/prisma"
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

  const { count } = await db.booking.deleteMany({
    where: {
      id: parsed.data,
      userId,
    },
  })

  revalidatePath("/")
  revalidatePath("/bookings")
  if (count === 0) {
    return { ok: false, code: CANCEL_BOOKING_ERROR_CODES.NOT_FOUND }
  }

  return { ok: true }
}
