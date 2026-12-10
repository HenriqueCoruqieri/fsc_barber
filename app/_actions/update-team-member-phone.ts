"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { db } from "../_lib/prisma"
import { getPanelActionAccess } from "../_data/get-panel-access"
import {
  PANEL_TEAM_ERROR_CODES,
  type PanelTeamActionResult,
} from "../_constants/panel"
import {
  formatPanelPhone,
  normalizePanelPhoneDigits,
} from "../_lib/panel-barbershop-settings"
import { panelTeamPhoneSchema } from "../_lib/panel-team-schemas"

const memberIdSchema = z.uuid()

export const updateTeamMemberPhone = async (
  memberId: string,
  input: unknown,
): Promise<PanelTeamActionResult> => {
  const result = await getPanelActionAccess({ ownerOnly: true })
  if (!result.ok) {
    return { ok: false, code: PANEL_TEAM_ERROR_CODES[result.code] }
  }
  const { barbershopId } = result.access

  const parsedId = memberIdSchema.safeParse(memberId)
  const parsed = panelTeamPhoneSchema.safeParse(input)
  if (!parsedId.success || !parsed.success) {
    return { ok: false, code: PANEL_TEAM_ERROR_CODES.INVALID }
  }

  const { count } = await db.barbershopMember.updateMany({
    where: { id: parsedId.data, barbershopId },
    data: {
      phone: formatPanelPhone(normalizePanelPhoneDigits(parsed.data.phone)),
    },
  })
  if (count === 0) {
    return { ok: false, code: PANEL_TEAM_ERROR_CODES.NOT_FOUND }
  }

  revalidatePath("/panel", "layout")
  return { ok: true }
}
