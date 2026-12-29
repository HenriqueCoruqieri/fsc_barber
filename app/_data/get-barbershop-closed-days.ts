import { db } from "../_lib/prisma"
import {
  addBarbershopDays,
  getBarbershopDay,
  getBarbershopWeekday,
  getBookingWindowLastDay,
} from "../_lib/booking-schedule"
import { findClosuresInRange } from "../_lib/barbershop-closures"

export const getBarbershopClosedDays = async (
  barbershopId: string,
  bookingWindowDays: number,
  openWeekdays: number[],
): Promise<string[]> => {
  const today = getBarbershopDay(new Date())
  const lastDay = getBookingWindowLastDay(today, bookingWindowDays)
  const closures = await findClosuresInRange(db, barbershopId, today, lastDay)

  const days = new Set<string>()
  for (const closure of closures) {
    if (closure.opensAt !== null || closure.closesAt !== null) continue
    const from = closure.startDay > today ? closure.startDay : today
    const to = closure.endDay < lastDay ? closure.endDay : lastDay
    for (let day = from; day <= to; day = addBarbershopDays(day, 1)) {
      if (openWeekdays.includes(getBarbershopWeekday(day))) days.add(day)
    }
  }
  return [...days].sort()
}
