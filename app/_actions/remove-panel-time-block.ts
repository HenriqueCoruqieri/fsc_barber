"use server"

import { revalidatePath } from "next/cache"
import { db } from "../_lib/prisma"
import { getPanelActionAccess } from "../_data/get-panel-access"
import { PANEL_TIME_BLOCK_ERROR_CODES } from "../_constants/time-blocks"
import {
  barbershopDayToDbDate,
  getBarbershopDay,
  getBarbershopTime,
  toMinutes,
} from "../_lib/booking-schedule"
import { panelTimeBlockIdSchema } from "../_lib/panel-time-block-schemas"
import type { PanelTimeBlockActionResult } from "../_lib/panel-time-block"

export const removePanelTimeBlock = async (
  blockId: unknown,
): Promise<PanelTimeBlockActionResult> => {
  const access = await getPanelActionAccess({ ownerOnly: true })
  if (!access.ok) {
    return { ok: false, code: PANEL_TIME_BLOCK_ERROR_CODES[access.code] }
  }
  const { barbershopId } = access.access

  const parsed = panelTimeBlockIdSchema.safeParse(blockId)
  if (!parsed.success) {
    return { ok: false, code: PANEL_TIME_BLOCK_ERROR_CODES.INVALID }
  }

  const now = new Date()
  const todayDb = barbershopDayToDbDate(getBarbershopDay(now))
  const nowMinutes = toMinutes(getBarbershopTime(now))

  const { count } = await db.barberTimeBlock.deleteMany({
    where: {
      id: parsed.data,
      barbershopId,
      OR: [
        { day: { gt: todayDb } },
        { day: todayDb, endMinute: { gt: nowMinutes } },
      ],
    },
  })

  revalidatePath("/panel", "layout")
  revalidatePath("/(client)/barbershops/[id]", "page")
  if (count === 0) {
    return { ok: false, code: PANEL_TIME_BLOCK_ERROR_CODES.NOT_FOUND }
  }
  return { ok: true }
}
