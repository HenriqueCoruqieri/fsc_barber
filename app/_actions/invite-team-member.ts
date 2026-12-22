"use server"

import { revalidatePath } from "next/cache"
import { Prisma } from "@prisma/client"
import { db } from "../_lib/prisma"
import { getPanelActionAccess } from "../_data/get-panel-access"
import {
  PANEL_TEAM_ERROR_CODES,
  type PanelTeamInviteResult,
} from "../_constants/panel"
import { sendTeamAddedEmail, sendTeamSetupEmail } from "../_lib/auth-emails"
import {
  formatPanelPhone,
  normalizePanelPhoneDigits,
} from "../_lib/panel-barbershop-settings"
import { panelTeamInviteSchema } from "../_lib/panel-team-schemas"
import { PANEL_TEAM_PENDING_LIMIT } from "../_lib/panel-team"

type InviteOutcome =
  | { ok: true; kind: "invited" | "linked"; name: string }
  | { ok: false; code: keyof typeof PANEL_TEAM_ERROR_CODES }

const grantActiveServices = async (
  tx: Prisma.TransactionClient,
  memberId: string,
  barbershopId: string,
) => {
  const services = await tx.barbershopService.findMany({
    where: { barbershopId, active: true },
    select: { id: true },
  })
  await tx.barberService.createMany({
    data: services.map((service) => ({
      memberId,
      serviceId: service.id,
      barbershopId,
    })),
  })
}

const isUniqueViolation = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === "P2002"

export const inviteTeamMember = async (
  input: unknown,
): Promise<PanelTeamInviteResult> => {
  const result = await getPanelActionAccess({ ownerOnly: true })
  if (!result.ok) {
    return { ok: false, code: PANEL_TEAM_ERROR_CODES[result.code] }
  }
  const { barbershopId, barbershopName } = result.access

  const parsed = panelTeamInviteSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, code: PANEL_TEAM_ERROR_CODES.INVALID }
  }
  const { name, email } = parsed.data
  const phone = formatPanelPhone(normalizePanelPhoneDigits(parsed.data.phone))

  let outcome: InviteOutcome
  try {
    outcome = await db.$transaction(async (tx): Promise<InviteOutcome> => {
      await tx.$queryRaw`SELECT 1 FROM "Barbershop" WHERE "id" = ${barbershopId} FOR UPDATE`

      const existing = await tx.user.findFirst({
        where: { email: { equals: email, mode: "insensitive" } },
        select: {
          id: true,
          name: true,
          email: true,
          barbershopMember: { select: { barbershopId: true } },
          _count: { select: { accounts: true } },
        },
      })

      if (existing?.barbershopMember) {
        return {
          ok: false,
          code:
            existing.barbershopMember.barbershopId === barbershopId
              ? "ALREADY_MEMBER"
              : "OTHER_BARBERSHOP",
        }
      }

      if (existing) {
        const hasPassword =
          (await tx.user.count({
            where: { id: existing.id, password: { not: null } },
          })) > 0
        if (hasPassword || existing._count.accounts > 0) {
          const linkedMember = await tx.barbershopMember.create({
            data: {
              userId: existing.id,
              barbershopId,
              role: "BARBER",
              phone,
            },
            select: { id: true },
          })
          await grantActiveServices(tx, linkedMember.id, barbershopId)
          return {
            ok: true,
            kind: "linked",
            name: existing.name?.trim() || existing.email || name,
          }
        }
      }

      const pendingCount = await tx.barbershopMember.count({
        where: {
          barbershopId,
          user: { password: null, accounts: { none: {} } },
        },
      })
      if (pendingCount >= PANEL_TEAM_PENDING_LIMIT) {
        return { ok: false, code: "TOO_MANY_PENDING" }
      }

      const userId = existing
        ? (
            await tx.user.update({
              where: { id: existing.id },
              data: { name },
              select: { id: true },
            })
          ).id
        : (
            await tx.user.create({
              data: { name, email, emailVerified: null },
              select: { id: true },
            })
          ).id

      const invitedMember = await tx.barbershopMember.create({
        data: { userId, barbershopId, role: "BARBER", phone },
        select: { id: true },
      })
      await grantActiveServices(tx, invitedMember.id, barbershopId)
      return { ok: true, kind: "invited", name }
    })
  } catch (error) {
    if (!isUniqueViolation(error)) throw error
    const member = await db.barbershopMember.findFirst({
      where: { user: { email: { equals: email, mode: "insensitive" } } },
      select: { barbershopId: true },
    })
    if (!member) throw error
    outcome = {
      ok: false,
      code:
        member.barbershopId === barbershopId
          ? "ALREADY_MEMBER"
          : "OTHER_BARBERSHOP",
    }
  }

  if (!outcome.ok) {
    return { ok: false, code: PANEL_TEAM_ERROR_CODES[outcome.code] }
  }

  const emailResult =
    outcome.kind === "invited"
      ? await sendTeamSetupEmail(email, barbershopName)
      : await sendTeamAddedEmail(email, barbershopName)

  revalidatePath("/panel", "layout")
  return {
    ok: true,
    kind: outcome.kind,
    emailSent: emailResult === "sent",
    name: outcome.name,
  }
}
