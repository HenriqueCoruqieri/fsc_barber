import { cache } from "react"
import { requirePanelMember } from "./get-panel-access"
import { getBarbershopDay } from "../_lib/booking-schedule"
import formatDuration from "../_helpers/format-duration"
import { formatPanelPrice } from "../_lib/panel-dashboard"
import {
  buildPanelServicesSummary,
  type PanelService,
  type PanelServices,
} from "../_lib/panel-services"
import { db } from "../_lib/prisma"
import getInitials from "../_helpers/get-initials"

const loadOwnerTeam = async (barbershopId: string) => {
  const [members, barberServiceRows] = await Promise.all([
    db.barbershopMember.findMany({
      where: { barbershopId },
      select: {
        id: true,
        takesBookings: true,
        user: {
          select: {
            id: true,
            name: true,
            image: true,
            _count: { select: { accounts: true } },
          },
        },
      },
    }),
    db.barberService.findMany({
      where: { barbershopId },
      select: { memberId: true, serviceId: true },
    }),
  ])

  const withPassword = await db.user.findMany({
    where: {
      id: { in: members.map((member) => member.user.id) },
      password: { not: null },
    },
    select: { id: true },
  })
  const passwordIds = new Set(withPassword.map((user) => user.id))

  const team = members
    .map((member) => {
      const name = member.user.name?.trim() || "Usuário"
      return {
        id: member.id,
        name,
        image: member.user.image,
        initials: getInitials(name),
        takesBookings: member.takesBookings,
        pending:
          !passwordIds.has(member.user.id) && member.user._count.accounts === 0,
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))

  return { team, barberServiceRows }
}

export const getPanelServices = cache(async (): Promise<PanelServices> => {
  const access = await requirePanelMember()
  const barbershopId = access.barbershopId
  const isOwner = access.role === "OWNER"

  const [rows, futureGroups] = await Promise.all([
    db.barbershopService.findMany({
      where: { barbershopId },
      select: {
        id: true,
        name: true,
        description: true,
        imageUrl: true,
        price: true,
        durationMinutes: true,
        active: true,
      },
    }),
    db.booking.groupBy({
      by: ["serviceId"],
      where: { barbershopId, date: { gt: new Date() } },
      _count: { _all: true },
      _min: { date: true },
    }),
  ])

  const { team, barberServiceRows } = isOwner
    ? await loadOwnerTeam(barbershopId)
    : { team: [], barberServiceRows: [] }

  const memberIdsByService = new Map<string, string[]>()
  for (const row of barberServiceRows) {
    const ids = memberIdsByService.get(row.serviceId) ?? []
    ids.push(row.memberId)
    memberIdsByService.set(row.serviceId, ids)
  }

  const futureByService = new Map(
    futureGroups.map((group) => [group.serviceId, group]),
  )

  const services: PanelService[] = rows.map((row) => {
    const price = Number(row.price)
    const future = futureByService.get(row.id)
    const nextDate = future?._min.date ?? null
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      imageUrl: row.imageUrl,
      price,
      priceLabel: formatPanelPrice(price),
      priceInput: price.toFixed(2).replace(".", ","),
      durationMinutes: row.durationMinutes,
      durationLabel: formatDuration(row.durationMinutes),
      active: row.active,
      futureBookingsCount: future?._count._all ?? 0,
      nextBookingDay: nextDate ? getBarbershopDay(nextDate) : null,
      memberIds: memberIdsByService.get(row.id) ?? [],
    }
  })

  return {
    canManage: isOwner,
    team,
    summaryLabel: buildPanelServicesSummary(services),
    services,
  }
})
