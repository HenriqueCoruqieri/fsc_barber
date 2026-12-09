"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { db } from "../_lib/prisma"
import { getPanelActionAccess } from "../_data/get-panel-access"
import {
  PANEL_CANCEL_BOOKING_ERROR_CODES,
  type PanelCancelBookingErrorCode,
} from "../_constants/panel"

const bookingIdSchema = z.uuid("Reserva inválida")

type CancelPanelBookingResult =
  | { ok: true }
  | { ok: false; code: PanelCancelBookingErrorCode }

export const cancelPanelBooking = async (
  bookingId: string,
): Promise<CancelPanelBookingResult> => {
  const result = await getPanelActionAccess({ ownerOnly: true })
  if (!result.ok) {
    return { ok: false, code: PANEL_CANCEL_BOOKING_ERROR_CODES[result.code] }
  }
  const { access } = result

  const parsed = bookingIdSchema.safeParse(bookingId)
  if (!parsed.success) {
    return { ok: false, code: PANEL_CANCEL_BOOKING_ERROR_CODES.INVALID }
  }

  const { count } = await db.booking.deleteMany({
    where: {
      id: parsed.data,
      barbershopId: access.barbershopId,
      date: { gt: new Date() },
    },
  })

  if (count === 0) {
    const existing = await db.booking.findFirst({
      where: { id: parsed.data, barbershopId: access.barbershopId },
      select: { id: true },
    })
    return {
      ok: false,
      code: existing
        ? PANEL_CANCEL_BOOKING_ERROR_CODES.NOT_FUTURE
        : PANEL_CANCEL_BOOKING_ERROR_CODES.NOT_FOUND,
    }
  }

  revalidatePath("/panel/agenda")
  revalidatePath("/panel")
  revalidatePath("/bookings")
  revalidatePath("/(client)/barbershops/[id]", "page")
  revalidatePath("/")

  return { ok: true }
}
