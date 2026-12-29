import type { Prisma } from "@prisma/client"
import {
  formatTime,
  getBarbershopDay,
  getBarbershopTime,
  barbershopDayToDbDate,
  dbDateToBarbershopDay,
  getEffectiveDayHours,
  type DayHours,
} from "./booking-schedule"
import { NO_BARBER_LABEL } from "../_constants/booking"
import { buildAgendaHref } from "./panel-agenda"
import type { PanelClosureConflict, PanelClosureItem } from "./panel-closure"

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

export const pickClosureForDay = (rows: BarbershopClosureRow[], day: string) =>
  rows.find((row) => row.startDay <= day && row.endDay >= day) ?? null

export interface ClosureEffect {
  kind: "FULL" | "PARTIAL" | "NONE"
  opensLater: boolean
  closesEarlier: boolean
}

export const getClosureEffect = (
  closure: DayHours,
  weekly: DayHours | null,
): ClosureEffect => {
  if (closure.opensAt === null || closure.closesAt === null) {
    return { kind: "FULL", opensLater: false, closesEarlier: false }
  }
  const effective = getEffectiveDayHours(weekly, closure)
  if (effective.opensAt === null || effective.closesAt === null) {
    return { kind: "FULL", opensLater: false, closesEarlier: false }
  }
  const opensLater =
    weekly?.opensAt != null && effective.opensAt > weekly.opensAt
  const closesEarlier =
    weekly?.closesAt != null && effective.closesAt < weekly.closesAt
  return {
    kind: opensLater || closesEarlier ? "PARTIAL" : "NONE",
    opensLater,
    closesEarlier,
  }
}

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

  const { kind, opensLater, closesEarlier } = getClosureEffect(
    { opensAt: row.opensAt, closesAt: row.closesAt },
    weekly,
  )
  if (kind === "FULL") {
    return { ...base, detail: "Fechada o dia todo", badge: "CLOSED" }
  }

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

interface ConflictBookingRow {
  id: string
  date: Date
  user: { name: string | null }
  barber: { name: string | null } | null
}

export const toPanelClosureConflict = (
  booking: ConflictBookingRow,
): PanelClosureConflict => {
  const day = getBarbershopDay(booking.date)
  return {
    id: booking.id,
    dateLabel: formatClosureDay(day),
    time: getBarbershopTime(booking.date),
    clientName: booking.user.name?.trim() || "Cliente",
    barberName: booking.barber?.name?.trim() || NO_BARBER_LABEL,
    agendaHref: `/panel/agenda${buildAgendaHref(day, null)}`,
  }
}
