import { BARBERSHOP_TIMEZONE, BOOKING_ERROR_CODES } from "../_constants/booking"

export const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number)
  return hours * 60 + minutes
}

export const formatTime = (totalMinutes: number) => {
  const hours = String(Math.floor(totalMinutes / 60)).padStart(2, "0")
  const minutes = String(totalMinutes % 60).padStart(2, "0")
  return `${hours}:${minutes}`
}

export interface BookingGridOptions {
  opensAt: number | null
  closesAt: number | null
  intervalMinutes: number
  durationMinutes: number
}

export const getBookingTimeList = ({
  opensAt,
  closesAt,
  intervalMinutes,
  durationMinutes,
}: BookingGridOptions): string[] => {
  if (opensAt === null || closesAt === null) return []
  const times: string[] = []
  for (
    let current = opensAt;
    current < closesAt && current + durationMinutes <= closesAt;
    current += intervalMinutes
  ) {
    times.push(formatTime(current))
  }
  return times
}

const barbershopTimeFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: BARBERSHOP_TIMEZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

const barbershopDateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: BARBERSHOP_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
})

const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/

const toValidDate = (instant: Date): Date => {
  const date = new Date(instant)
  if (Number.isNaN(date.getTime())) {
    throw new Error("Data inválida")
  }
  return date
}

const getBarbershopParts = (instant: Date) => {
  const parts = barbershopDateTimeFormatter.formatToParts(toValidDate(instant))
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value)
  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    hour: read("hour"),
    minute: read("minute"),
    second: read("second"),
  }
}

const pad = (value: number, size = 2) => String(value).padStart(size, "0")

const getBarbershopOffsetMs = (instant: Date) => {
  const p = getBarbershopParts(instant)
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  const truncated = instant.getTime() - (instant.getTime() % 1000)
  return asUtc - truncated
}

export const isValidBarbershopDay = (day: string): boolean => {
  const match = DAY_PATTERN.exec(day)
  if (!match) return false
  const [year, month, dayOfMonth] = match.slice(1).map(Number)
  const date = new Date(Date.UTC(year, month - 1, dayOfMonth))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === dayOfMonth
  )
}

export const barbershopDateTimeToDate = (day: string, time: string): Date => {
  const dayMatch = DAY_PATTERN.exec(day)
  const timeMatch = TIME_PATTERN.exec(time)
  if (!dayMatch || !timeMatch || !isValidBarbershopDay(day)) {
    return new Date(Number.NaN)
  }
  const [year, month, dayOfMonth] = dayMatch.slice(1).map(Number)
  const [hours, minutes] = timeMatch.slice(1).map(Number)
  const wall = Date.UTC(year, month - 1, dayOfMonth, hours, minutes)
  let result = wall - getBarbershopOffsetMs(new Date(wall))
  result = wall - getBarbershopOffsetMs(new Date(result))
  return new Date(result)
}

export const getBarbershopDay = (instant: Date): string => {
  const p = getBarbershopParts(instant)
  return `${pad(p.year, 4)}-${pad(p.month)}-${pad(p.day)}`
}

export const getBarbershopTime = (instant: Date): string => {
  const p = getBarbershopParts(instant)
  return `${pad(p.hour)}:${pad(p.minute)}`
}

export const getBarbershopDayRange = (day: string) => {
  if (!isValidBarbershopDay(day)) {
    throw new Error("Dia inválido para o fuso da barbearia")
  }
  const start = barbershopDateTimeToDate(day, "00:00")
  const [year, month, dayOfMonth] = day.split("-").map(Number)
  const nextDay = new Date(Date.UTC(year, month - 1, dayOfMonth + 1))
  const nextDayString = `${pad(nextDay.getUTCFullYear(), 4)}-${pad(nextDay.getUTCMonth() + 1)}-${pad(nextDay.getUTCDate())}`
  const end = barbershopDateTimeToDate(nextDayString, "00:00")
  return { start, end }
}

export const addBarbershopDays = (day: string, amount: number): string => {
  const [year, month, dayOfMonth] = day.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, dayOfMonth + amount))
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

export const getBarbershopWeekday = (day: string): number => {
  const [year, month, dayOfMonth] = day.split("-").map(Number)
  return new Date(Date.UTC(year, month - 1, dayOfMonth)).getUTCDay()
}

export const getBarbershopWeekDays = (day: string): string[] => {
  const offset = (getBarbershopWeekday(day) + 6) % 7
  const monday = addBarbershopDays(day, -offset)
  return Array.from({ length: 7 }, (_, index) =>
    addBarbershopDays(monday, index),
  )
}

export const getBarbershopWeekRange = (day: string) => {
  const days = getBarbershopWeekDays(day)
  return {
    start: getBarbershopDayRange(days[0]).start,
    end: getBarbershopDayRange(days[6]).end,
  }
}

export const getBarbershopMonthRange = (day: string) => {
  const [year, month] = day.split("-").map(Number)
  const first = `${pad(year, 4)}-${pad(month)}-01`
  const nextFirst =
    month === 12
      ? `${pad(year + 1, 4)}-01-01`
      : `${pad(year, 4)}-${pad(month + 1)}-01`
  return {
    start: getBarbershopDayRange(first).start,
    end: getBarbershopDayRange(nextFirst).start,
  }
}

export const barbershopDayToLocalDate = (day: string): Date => {
  const [year, month, dayOfMonth] = day.split("-").map(Number)
  return new Date(year, month - 1, dayOfMonth)
}

export const getBarbershopNow = (now: Date = new Date()) => ({
  day: getBarbershopDay(now),
  time: getBarbershopTime(now),
})

export const isWithinBookingSchedule = (
  date: Date,
  { opensAt, closesAt, intervalMinutes, durationMinutes }: BookingGridOptions,
): boolean => {
  if (opensAt === null || closesAt === null) return false
  if (Number.isNaN(date.getTime())) return false
  if (date.getUTCSeconds() !== 0 || date.getUTCMilliseconds() !== 0) {
    return false
  }

  const parts = barbershopTimeFormatter.formatToParts(date)
  const hours = Number(parts.find((part) => part.type === "hour")?.value)
  const minutes = Number(parts.find((part) => part.type === "minute")?.value)
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return false

  const total = hours * 60 + minutes

  return (
    total >= opensAt &&
    total < closesAt &&
    total + durationMinutes <= closesAt &&
    (total - opensAt) % intervalMinutes === 0
  )
}

export interface BookingRules {
  minBookingLeadMinutes: number
  bookingWindowDays: number
}

export type BookingRuleFailure =
  | typeof BOOKING_ERROR_CODES.TOO_SOON
  | typeof BOOKING_ERROR_CODES.OUTSIDE_BOOKING_WINDOW

export const getBookingWindowLastDay = (today: string, windowDays: number) =>
  addBarbershopDays(today, windowDays - 1)

export const getEarliestBookingStart = (
  leadMinutes: number,
  now: Date = new Date(),
) => new Date(now.getTime() + leadMinutes * 60_000)

export const getBookingRuleFailure = (
  start: Date,
  rules: BookingRules,
  now: Date = new Date(),
): BookingRuleFailure | null => {
  if (
    start.getTime() <
    getEarliestBookingStart(rules.minBookingLeadMinutes, now).getTime()
  ) {
    return BOOKING_ERROR_CODES.TOO_SOON
  }
  const lastDay = getBookingWindowLastDay(
    getBarbershopDay(now),
    rules.bookingWindowDays,
  )
  if (getBarbershopDay(start) > lastDay) {
    return BOOKING_ERROR_CODES.OUTSIDE_BOOKING_WINDOW
  }
  return null
}

export const getCancellationDeadline = (start: Date, deadlineMinutes: number) =>
  new Date(start.getTime() - deadlineMinutes * 60_000)

export const getClientCancelCutoff = (
  deadlineMinutes: number,
  now: Date = new Date(),
) => new Date(now.getTime() + deadlineMinutes * 60_000)

export const canClientCancel = (
  start: Date,
  deadlineMinutes: number,
  now: Date = new Date(),
) => start.getTime() > getClientCancelCutoff(deadlineMinutes, now).getTime()

export const barbershopDayToDbDate = (day: string): Date =>
  new Date(`${day}T00:00:00.000Z`)

export const dbDateToBarbershopDay = (date: Date): string =>
  date.toISOString().slice(0, 10)

export interface DayHours {
  opensAt: number | null
  closesAt: number | null
}

const CLOSED_DAY_HOURS: DayHours = { opensAt: null, closesAt: null }

export const getEffectiveDayHours = (
  weekly: DayHours | null,
  closure: DayHours | null,
): DayHours => {
  if (!weekly || weekly.opensAt === null || weekly.closesAt === null) {
    return CLOSED_DAY_HOURS
  }
  if (!closure) return weekly
  if (closure.opensAt === null || closure.closesAt === null) {
    return CLOSED_DAY_HOURS
  }
  const opensAt = Math.max(weekly.opensAt, closure.opensAt)
  const closesAt = Math.min(weekly.closesAt, closure.closesAt)
  if (opensAt >= closesAt) return CLOSED_DAY_HOURS
  return { opensAt, closesAt }
}
