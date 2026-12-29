"use server"

import { revalidatePath } from "next/cache"
import { db } from "../_lib/prisma"
import { getPanelActionAccess } from "../_data/get-panel-access"
import { PANEL_CLOSURE_ERROR_CODES } from "../_constants/closures"
import { panelClosureIdSchema } from "../_lib/panel-closure-schemas"
import type { PanelClosureActionResult } from "../_lib/panel-closure"

export const removePanelClosure = async (
  closureId: unknown,
): Promise<PanelClosureActionResult> => {
  const result = await getPanelActionAccess({ ownerOnly: true })
  if (!result.ok) {
    return { ok: false, code: PANEL_CLOSURE_ERROR_CODES[result.code] }
  }
  const { barbershopId } = result.access

  const parsed = panelClosureIdSchema.safeParse(closureId)
  if (!parsed.success) {
    return { ok: false, code: PANEL_CLOSURE_ERROR_CODES.INVALID }
  }

  const { count } = await db.barbershopClosure.deleteMany({
    where: { id: parsed.data, barbershopId },
  })

  revalidatePath("/panel", "layout")
  revalidatePath("/(client)/barbershops/[id]", "page")
  revalidatePath("/")
  if (count === 0) {
    return { ok: false, code: PANEL_CLOSURE_ERROR_CODES.NOT_FOUND }
  }
  return { ok: true }
}
