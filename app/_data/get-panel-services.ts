import { cache } from "react"
import { requirePanelMember } from "./get-panel-access"
import { getBarbershopDay } from "../_lib/booking-schedule"
import { formatPanelDuration } from "../_lib/panel-agenda"
import { formatPanelPrice } from "../_lib/panel-dashboard"
import {
  buildPanelServicesSummary,
  type PanelService,
  type PanelServices,
} from "../_lib/panel-services"
import { db } from "../_lib/prisma"

export const getPanelServices = cache(async (): Promise<PanelServices> => {
  const access = await requirePanelMember()
  const barbershopId = access.barbershopId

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
      durationLabel: formatPanelDuration(row.durationMinutes),
      active: row.active,
      futureBookingsCount: future?._count._all ?? 0,
      nextBookingDay: nextDate ? getBarbershopDay(nextDate) : null,
    }
  })

  return {
    canManage: access.role === "OWNER",
    summaryLabel: buildPanelServicesSummary(services),
    services,
  }
})
