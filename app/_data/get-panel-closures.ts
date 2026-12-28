import { cache } from "react"
import { db } from "../_lib/prisma"
import {
  barbershopDayToDbDate,
  dbDateToBarbershopDay,
  getBarbershopDay,
  getBarbershopWeekday,
} from "../_lib/booking-schedule"
import { toPanelClosureItem } from "../_lib/barbershop-closures"
import type { PanelClosureItem } from "../_lib/panel-closure"
import { requireOwner } from "./get-panel-access"

export const getPanelClosures = cache(async (): Promise<PanelClosureItem[]> => {
  const { barbershopId } = await requireOwner()
  const today = getBarbershopDay(new Date())

  const [rows, openingHours] = await Promise.all([
    db.barbershopClosure.findMany({
      where: { barbershopId, endDay: { gte: barbershopDayToDbDate(today) } },
      orderBy: [{ startDay: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        startDay: true,
        endDay: true,
        opensAt: true,
        closesAt: true,
        title: true,
      },
    }),
    db.barbershopOpeningHour.findMany({
      where: { barbershopId },
      select: { weekday: true, opensAt: true, closesAt: true },
    }),
  ])

  return rows.map((row) => {
    const closure = {
      ...row,
      startDay: dbDateToBarbershopDay(row.startDay),
      endDay: dbDateToBarbershopDay(row.endDay),
    }
    const weekly =
      openingHours.find(
        (hour) => hour.weekday === getBarbershopWeekday(closure.startDay),
      ) ?? null
    return toPanelClosureItem(closure, weekly)
  })
})
