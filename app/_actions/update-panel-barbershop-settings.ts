"use server"

import { revalidatePath } from "next/cache"
import { db } from "../_lib/prisma"
import { getPanelActionAccess } from "../_data/get-panel-access"
import {
  PANEL_BARBERSHOP_ERROR_CODES,
  type PanelBarbershopActionResult,
} from "../_constants/panel"
import {
  panelBarbershopSettingsSchema,
  toPanelBarbershopSettingsData,
} from "../_lib/panel-barbershop-schemas"

export const updatePanelBarbershopSettings = async (
  input: unknown,
): Promise<PanelBarbershopActionResult> => {
  const result = await getPanelActionAccess({ ownerOnly: true })
  if (!result.ok) {
    return { ok: false, code: PANEL_BARBERSHOP_ERROR_CODES[result.code] }
  }
  const { barbershopId } = result.access

  const parsed = panelBarbershopSettingsSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, code: PANEL_BARBERSHOP_ERROR_CODES.INVALID }
  }
  const data = toPanelBarbershopSettingsData(parsed.data)

  await db.$transaction(async (tx) => {
    await tx.barbershop.update({
      where: { id: barbershopId },
      data: {
        name: data.name,
        description: data.description,
        address: data.address,
        imageUrl: data.imageUrl,
        phones: data.phones,
        slotIntervalMinutes: data.slotIntervalMinutes,
        minBookingLeadMinutes: data.minBookingLeadMinutes,
        bookingWindowDays: data.bookingWindowDays,
        cancellationDeadlineMinutes: data.cancellationDeadlineMinutes,
      },
      select: { id: true },
    })

    for (const day of data.openingDays) {
      await tx.barbershopOpeningHour.upsert({
        where: {
          barbershopId_weekday: { barbershopId, weekday: day.weekday },
        },
        update: { opensAt: day.opensAt, closesAt: day.closesAt },
        create: {
          barbershopId,
          weekday: day.weekday,
          opensAt: day.opensAt,
          closesAt: day.closesAt,
        },
      })
    }
  })

  revalidatePath("/panel", "layout")
  revalidatePath("/(client)/barbershops/[id]", "page")
  revalidatePath("/(client)/barbershops", "page")
  revalidatePath("/bookings")
  revalidatePath("/")
  return { ok: true }
}
