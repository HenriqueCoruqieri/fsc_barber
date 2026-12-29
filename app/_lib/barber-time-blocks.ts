import type { Prisma } from "@prisma/client"
import type { db } from "./prisma"
import type { BusySlot } from "./booking-barbers"
import {
  barbershopDayToDbDate,
  dbDateToBarbershopDay,
} from "./booking-schedule"

type TimeBlockClient =
  | Pick<Prisma.TransactionClient, "barberTimeBlock">
  | Pick<typeof db, "barberTimeBlock">

export interface BarberTimeBlockRow {
  id: string
  memberId: string
  day: string
  startMinute: number
  endMinute: number
  reason: string | null
}

const blockSelect = {
  id: true,
  memberId: true,
  day: true,
  startMinute: true,
  endMinute: true,
  reason: true,
} as const

const toRow = (row: {
  id: string
  memberId: string
  day: Date
  startMinute: number
  endMinute: number
  reason: string | null
}): BarberTimeBlockRow => ({ ...row, day: dbDateToBarbershopDay(row.day) })

export const findBarberBlocksForDay = async (
  client: TimeBlockClient,
  memberId: string,
  day: string,
): Promise<BarberTimeBlockRow[]> => {
  const rows = await client.barberTimeBlock.findMany({
    where: { memberId, day: barbershopDayToDbDate(day) },
    orderBy: { startMinute: "asc" },
    select: blockSelect,
  })
  return rows.map(toRow)
}

export const findBlocksForDayRange = async (
  client: TimeBlockClient,
  barbershopId: string,
  fromDay: string,
  toDay: string,
): Promise<BarberTimeBlockRow[]> => {
  const rows = await client.barberTimeBlock.findMany({
    where: {
      barbershopId,
      day: {
        gte: barbershopDayToDbDate(fromDay),
        lte: barbershopDayToDbDate(toDay),
      },
    },
    orderBy: [{ day: "asc" }, { startMinute: "asc" }],
    select: blockSelect,
  })
  return rows.map(toRow)
}

export const toBusySlot = (
  block: Pick<BarberTimeBlockRow, "startMinute" | "endMinute">,
  barberId: string,
): BusySlot => ({
  barberId,
  start: block.startMinute,
  end: block.endMinute,
})
