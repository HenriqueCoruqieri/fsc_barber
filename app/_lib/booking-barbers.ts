import {
  DEFAULT_BOOKING_LEAD_MINUTES,
  DEFAULT_BOOKING_SLOT_INTERVAL_MINUTES,
  DEFAULT_BOOKING_WINDOW_DAYS,
} from "../_constants/booking"
import {
  barbershopDateTimeToDate,
  getBarbershopNow,
  getBookingTimeList,
  getBookingWindowLastDay,
  getEarliestBookingStart,
  toMinutes,
} from "./booking-schedule"

export interface BookingBarber {
  id: string
  name: string
  image: string | null
  initials: string
}

export interface DayBarber extends BookingBarber {
  hasTimes: boolean
}

export interface BusySlot {
  barberId: string
  start: number
  end: number
}

export interface DayAvailability {
  barbers: BookingBarber[]
  busy: BusySlot[]
  slotIntervalMinutes: number
  serviceDurationMinutes: number
  minBookingLeadMinutes: number
  bookingWindowDays: number
  opensAt: number | null
  closesAt: number | null
  closed: boolean
}

export const EMPTY_DAY_AVAILABILITY: DayAvailability = {
  barbers: [],
  busy: [],
  slotIntervalMinutes: DEFAULT_BOOKING_SLOT_INTERVAL_MINUTES,
  serviceDurationMinutes: 0,
  minBookingLeadMinutes: DEFAULT_BOOKING_LEAD_MINUTES,
  bookingWindowDays: DEFAULT_BOOKING_WINDOW_DAYS,
  opensAt: null,
  closesAt: null,
  closed: false,
}

export const overlaps = (
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
) => aStart < bEnd && bStart < aEnd

export const isBarberBusyAt = (
  busy: BusySlot[],
  barberId: string,
  minute: number,
) =>
  busy.some(
    (slot) =>
      slot.barberId === barberId && slot.start <= minute && minute < slot.end,
  )

export const isBarberFreeAt = (
  availability: DayAvailability,
  barberId: string,
  time: string,
) => {
  const start = toMinutes(time)
  const end = start + availability.serviceDurationMinutes
  return !availability.busy.some(
    (slot) =>
      slot.barberId === barberId && overlaps(start, end, slot.start, slot.end),
  )
}

export const getBarberTimeList = (
  availability: DayAvailability,
  day: string,
  barberId: string,
) => {
  const nowDate = new Date()
  const now = getBarbershopNow(nowDate)
  const lastDay = getBookingWindowLastDay(
    now.day,
    availability.bookingWindowDays,
  )
  if (day > lastDay) return []
  const isToday = day === now.day
  const earliestMs = getEarliestBookingStart(
    availability.minBookingLeadMinutes,
    nowDate,
  ).getTime()

  return getBookingTimeList({
    opensAt: availability.opensAt,
    closesAt: availability.closesAt,
    intervalMinutes: availability.slotIntervalMinutes,
    durationMinutes: availability.serviceDurationMinutes,
  }).filter(
    (time) =>
      !(isToday && time <= now.time) &&
      barbershopDateTimeToDate(day, time).getTime() >= earliestMs &&
      isBarberFreeAt(availability, barberId, time),
  )
}
