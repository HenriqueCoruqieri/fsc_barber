"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { db } from "../_lib/prisma"
import { getPanelActionAccess } from "../_data/get-panel-access"
import {
  PANEL_TEAM_ERROR_CODES,
  type PanelTeamActionResult,
} from "../_constants/panel"
import { AUTH_TOKEN_TYPES } from "../_constants/auth"
import { buildIdentifier, revokeAuthTokens } from "../_lib/auth-tokens"

const memberIdSchema = z.uuid()

export const removeTeamMember = async (
  memberId: string,
): Promise<PanelTeamActionResult> => {
  const result = await getPanelActionAccess({ ownerOnly: true })
  if (!result.ok) {
    return { ok: false, code: PANEL_TEAM_ERROR_CODES[result.code] }
  }
  const { barbershopId } = result.access

  const parsedId = memberIdSchema.safeParse(memberId)
  if (!parsedId.success) {
    return { ok: false, code: PANEL_TEAM_ERROR_CODES.INVALID }
  }
  const id = parsedId.data

  const outcome = await db.$transaction(
    async (tx): Promise<PanelTeamActionResult> => {
      await tx.$queryRaw`SELECT 1 FROM "BarbershopMember" WHERE "id" = ${id} AND "barbershopId" = ${barbershopId} FOR UPDATE`

      const member = await tx.barbershopMember.findFirst({
        where: { id, barbershopId },
        select: { userId: true, role: true },
      })
      if (!member) {
        return { ok: false, code: PANEL_TEAM_ERROR_CODES.NOT_FOUND }
      }
      if (member.role === "OWNER") {
        return { ok: false, code: PANEL_TEAM_ERROR_CODES.FORBIDDEN }
      }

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

      const lockedUser = await tx.user.findUnique({
        where: { id: member.userId },
        select: { email: true },
      })
      if (lockedUser?.email) {
        const setupIdentifier = buildIdentifier(
          AUTH_TOKEN_TYPES.SETUP,
          lockedUser.email,
        )
        await tx.$queryRaw`SELECT 1 FROM "verification_tokens" WHERE "identifier" = ${setupIdentifier} FOR UPDATE`
      }

      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${member.userId} FOR UPDATE`

      const user = await tx.user.findUnique({
        where: { id: member.userId },
        select: {
          email: true,
          _count: { select: { accounts: true, bookings: true } },
        },
      })
      const hasPassword =
        (await tx.user.count({
          where: { id: member.userId, password: { not: null } },
        })) > 0
      const wasPending = !!user && !hasPassword && user._count.accounts === 0

      if (wasPending && user?.email) {
        await revokeAuthTokens(AUTH_TOKEN_TYPES.SETUP, user.email, tx)
        await tx.verificationToken.deleteMany({
          where: {
            identifier: buildIdentifier(AUTH_TOKEN_TYPES.SETUP, user.email),
          },
        })
      }

      const { count } = await tx.barbershopMember.deleteMany({
        where: { id, barbershopId },
      })
      if (count === 0) {
        return { ok: false, code: PANEL_TEAM_ERROR_CODES.NOT_FOUND }
      }

      if (wasPending && user && user._count.bookings === 0) {
        await tx.user.delete({ where: { id: member.userId } })
      }

      return { ok: true, wasPending }
    },
  )

  if (outcome.ok) revalidatePath("/panel", "layout")
  return outcome
}
