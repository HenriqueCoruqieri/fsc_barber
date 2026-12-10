"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { db } from "../_lib/prisma"
import { getPanelActionAccess } from "../_data/get-panel-access"
import {
  PANEL_TEAM_ERROR_CODES,
  type PanelTeamActionResult,
} from "../_constants/panel"
import { sendTeamSetupEmail } from "../_lib/auth-emails"

const memberIdSchema = z.uuid()

export const resendTeamInvite = async (
  memberId: string,
): Promise<PanelTeamActionResult> => {
  const result = await getPanelActionAccess({ ownerOnly: true })
  if (!result.ok) {
    return { ok: false, code: PANEL_TEAM_ERROR_CODES[result.code] }
  }
  const { barbershopId, barbershopName } = result.access

  const parsedId = memberIdSchema.safeParse(memberId)
  if (!parsedId.success) {
    return { ok: false, code: PANEL_TEAM_ERROR_CODES.INVALID }
  }

  const member = await db.barbershopMember.findFirst({
    where: { id: parsedId.data, barbershopId },
    select: {
      user: {
        select: {
          id: true,
          email: true,
          _count: { select: { accounts: true } },
        },
      },
    },
  })
  if (!member || !member.user.email) {
    return { ok: false, code: PANEL_TEAM_ERROR_CODES.NOT_FOUND }
  }

  const hasPassword =
    (await db.user.count({
      where: { id: member.user.id, password: { not: null } },
    })) > 0
  if (hasPassword || member.user._count.accounts > 0) {
    return { ok: false, code: PANEL_TEAM_ERROR_CODES.NOT_PENDING }
  }

  const sent = await sendTeamSetupEmail(member.user.email, barbershopName)
  if (sent === "rate_limited") {
    return { ok: false, code: PANEL_TEAM_ERROR_CODES.RATE_LIMITED }
  }
  if (sent === "failed") {
    revalidatePath("/panel", "layout")
    return { ok: false, code: PANEL_TEAM_ERROR_CODES.EMAIL_FAILED }
  }

  revalidatePath("/panel", "layout")
  return { ok: true }
}
