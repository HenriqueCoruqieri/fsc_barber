import { cache } from "react"
import { db } from "../_lib/prisma"
import { AUTH_TOKEN_TYPES } from "../_constants/auth"
import { PANEL_ROLE_LABELS } from "../_constants/panel"
import { getPanelInitials } from "../_lib/panel-dashboard"
import {
  PANEL_TEAM_PENDING_LIMIT,
  comparePanelTeamMembers,
  getPanelTeamExpiresLabel,
  type PanelTeam,
  type PanelTeamInvite,
  type PanelTeamMember,
} from "../_lib/panel-team"
import { buildIdentifier } from "../_lib/auth-tokens"
import { requireOwner } from "./get-panel-access"

export const getPanelTeam = cache(async (): Promise<PanelTeam> => {
  const { barbershopId } = await requireOwner()

  const rows = await db.barbershopMember.findMany({
    where: { barbershopId },
    select: {
      id: true,
      role: true,
      phone: true,
      takesBookings: true,
      createdAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          emailVerified: true,
          _count: { select: { accounts: true } },
        },
      },
    },
  })

  const withPassword = await db.user.findMany({
    where: {
      id: { in: rows.map((row) => row.user.id) },
      password: { not: null },
    },
    select: { id: true },
  })
  const passwordIds = new Set(withPassword.map((user) => user.id))

  const isPending = (row: (typeof rows)[number]) =>
    !passwordIds.has(row.user.id) && row.user._count.accounts === 0

  const pendingRows = rows.filter(isPending)
  const activeRows = rows.filter((row) => !isPending(row))

  const now = new Date()
  const tokenRows =
    pendingRows.length > 0
      ? await db.verificationToken.findMany({
          where: {
            identifier: {
              in: pendingRows.map((row) =>
                buildIdentifier(AUTH_TOKEN_TYPES.SETUP, row.user.email ?? ""),
              ),
            },
            expires: { gt: now },
          },
          select: { identifier: true, expires: true },
        })
      : []
  const latestExpiry = new Map<string, Date>()
  for (const token of tokenRows) {
    const current = latestExpiry.get(token.identifier)
    if (!current || token.expires > current) {
      latestExpiry.set(token.identifier, token.expires)
    }
  }

  const futureGroups =
    activeRows.length > 0
      ? await db.booking.groupBy({
          by: ["barberId"],
          where: {
            barberId: { in: activeRows.map((row) => row.user.id) },
            date: { gt: now },
          },
          _count: { _all: true },
        })
      : []
  const futureByBarber = new Map(
    futureGroups.map((group) => [group.barberId, group._count._all]),
  )

  const members: PanelTeamMember[] = activeRows
    .map((row) => {
      const displayName = row.user.name?.trim() || row.user.email || "Usuário"
      return {
        id: row.id,
        name: displayName,
        initials: getPanelInitials(displayName),
        phoneLabel: row.phone ?? "Sem telefone",
        phoneInput: row.phone ?? "",
        role: row.role,
        roleLabel: PANEL_ROLE_LABELS[row.role],
        emailUnverified:
          passwordIds.has(row.user.id) && row.user.emailVerified === null,
        canRemove: row.role === "BARBER",
        takesBookings: row.takesBookings,
        futureBookingsCount: futureByBarber.get(row.user.id) ?? 0,
      }
    })
    .sort(comparePanelTeamMembers)

  const invites: PanelTeamInvite[] = pendingRows
    .slice()
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .map((row) => {
      const email = row.user.email ?? ""
      return {
        id: row.id,
        name: row.user.name?.trim() || email || "Usuário",
        email,
        phoneInput: row.phone ?? "",
        ...getPanelTeamExpiresLabel(
          latestExpiry.get(buildIdentifier(AUTH_TOKEN_TYPES.SETUP, email)) ??
            null,
          now,
        ),
      }
    })

  return { members, invites, pendingLimit: PANEL_TEAM_PENDING_LIMIT }
})
