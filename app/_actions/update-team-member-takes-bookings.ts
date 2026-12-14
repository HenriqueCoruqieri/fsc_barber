"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { db } from "../_lib/prisma"
import { getPanelActionAccess } from "../_data/get-panel-access"
import {
  PANEL_TEAM_ERROR_CODES,
  type PanelTeamActionResult,
} from "../_constants/panel"

const takesBookingsSchema = z.object({
  memberId: z.uuid(),
  takesBookings: z.boolean(),
})

export const updateTeamMemberTakesBookings = async (
  memberId: string,
  takesBookings: boolean,
): Promise<PanelTeamActionResult> => {
  const result = await getPanelActionAccess({ ownerOnly: true })
  if (!result.ok) {
    return { ok: false, code: PANEL_TEAM_ERROR_CODES[result.code] }
  }
  const { barbershopId } = result.access

  const parsed = takesBookingsSchema.safeParse({ memberId, takesBookings })
  if (!parsed.success) {
    return { ok: false, code: PANEL_TEAM_ERROR_CODES.INVALID }
  }
  const { memberId: id, takesBookings: nextValue } = parsed.data

  const outcome = await db.$transaction(
    async (tx): Promise<PanelTeamActionResult> => {
      await tx.$queryRaw`SELECT 1 FROM "BarbershopMember" WHERE "id" = ${id} AND "barbershopId" = ${barbershopId} FOR UPDATE`

      const member = await tx.barbershopMember.findFirst({
        where: { id, barbershopId },
        select: {
          userId: true,
          takesBookings: true,
          user: { select: { _count: { select: { accounts: true } } } },
        },
      })
      if (!member) {
        return { ok: false, code: PANEL_TEAM_ERROR_CODES.NOT_FOUND }
      }

      const hasPassword =
        (await tx.user.count({
          where: { id: member.userId, password: { not: null } },
        })) > 0
      if (!hasPassword && member.user._count.accounts === 0) {
        return { ok: false, code: PANEL_TEAM_ERROR_CODES.NOT_FOUND }
      }

      if (member.takesBookings && !nextValue) {
        const futureBookingsCount = await tx.booking.count({
          where: { barberId: member.userId, date: { gt: new Date() } },
        })
        if (futureBookingsCount > 0) {
          return {
            ok: false,
            code: PANEL_TEAM_ERROR_CODES.HAS_FUTURE_BOOKINGS,
            futureBookingsCount,
          }
        }
      }

      await tx.barbershopMember.update({
        where: { id },
        data: { takesBookings: nextValue },
        select: { id: true },
      })
      return { ok: true }
    },
  )

  if (outcome.ok) {
    revalidatePath("/panel", "layout")
    revalidatePath("/(client)/barbershops/[id]", "page")
    revalidatePath("/")
  }
  return outcome
}
