import type { Prisma } from "@prisma/client"
import {
  formatTime,
  barbershopDayToDbDate,
  dbDateToBarbershopDay,
  getEffectiveDayHours,
  type DayHours,
} from "./booking-schedule"
import type { PanelClosureItem } from "./panel-closure"

type ClosureClient = Pick<Prisma.TransactionClient, "barbershopClosure">

export interface BarbershopClosureRow {
  id: string
  startDay: string
  endDay: string
  opensAt: number | null
  closesAt: number | null
  title: string
}

const MONTH_LABELS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
]

export const findClosureForDay = async (
  client: ClosureClient,
  barbershopId: string,
  day: string,
) => {
  const dbDay = barbershopDayToDbDate(day)
  return client.barbershopClosure.findFirst({
    where: { barbershopId, startDay: { lte: dbDay }, endDay: { gte: dbDay } },
    select: { title: true, opensAt: true, closesAt: true },
  })
}

export const findClosuresInRange = async (
  client: ClosureClient,
  barbershopId: string,
  fromDay: string,
  toDay: string,
): Promise<BarbershopClosureRow[]> => {
  const rows = await client.barbershopClosure.findMany({
    where: {
      barbershopId,
      startDay: { lte: barbershopDayToDbDate(toDay) },
      endDay: { gte: barbershopDayToDbDate(fromDay) },
    },
    orderBy: { startDay: "asc" },
    select: {
      id: true,
      startDay: true,
      endDay: true,
      opensAt: true,
      closesAt: true,
      title: true,
    },
  })
  return rows.map((row) => ({
    ...row,
    startDay: dbDateToBarbershopDay(row.startDay),
    endDay: dbDateToBarbershopDay(row.endDay),
  }))
}

export const formatClosureDay = (day: string) =>
  `${day.slice(8, 10)}/${day.slice(5, 7)}`

export const toPanelClosureItem = (
  row: BarbershopClosureRow,
  weekly: DayHours | null,
): PanelClosureItem => {
  const base = {
    id: row.id,
    startDay: row.startDay,
    endDay: row.endDay,
    dayNumber: row.startDay.slice(8, 10),
    monthLabel: MONTH_LABELS[Number(row.startDay.slice(5, 7)) - 1],
    title: row.title,
  }

  if (row.opensAt === null || row.closesAt === null) {
    const detail =
      row.startDay === row.endDay
        ? "Fechada o dia todo"
        : `Fechada de ${formatClosureDay(row.startDay)} a ${formatClosureDay(row.endDay)}`
    return { ...base, detail, badge: "CLOSED" }
  }

  const effective = getEffectiveDayHours(weekly, {
    opensAt: row.opensAt,
    closesAt: row.closesAt,
  })
  const opensLater =
    weekly?.opensAt != null && effective.opensAt !== null
      ? effective.opensAt > weekly.opensAt
      : false
  const closesEarlier =
    weekly?.closesAt != null && effective.closesAt !== null
      ? effective.closesAt < weekly.closesAt
      : false

  let detail: string
  if (opensLater && !closesEarlier) {
    detail = `Abre às ${formatTime(row.opensAt)}`
  } else if (closesEarlier && !opensLater) {
    detail = `Fecha às ${formatTime(row.closesAt)}`
  } else {
    detail = `Aberta das ${formatTime(row.opensAt)} às ${formatTime(row.closesAt)}`
  }
  return { ...base, detail, badge: "PARTIAL" }
}
