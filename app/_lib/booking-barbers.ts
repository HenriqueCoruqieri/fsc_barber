import { DEFAULT_BOOKING_SLOT_INTERVAL_MINUTES } from "../_constants/booking"
import {
  getBarbershopNow,
  getBookingTimeList,
  toMinutes,
} from "./booking-schedule"

export interface BookingBarber {
  id: string
  name: string
  image: string | null
  initials: string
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
}

export const EMPTY_DAY_AVAILABILITY: DayAvailability = {
  barbers: [],
  busy: [],
  slotIntervalMinutes: DEFAULT_BOOKING_SLOT_INTERVAL_MINUTES,
  serviceDurationMinutes: 0,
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

export const getFreeBarbersAt = (
  availability: DayAvailability,
  time: string,
): BookingBarber[] =>
  availability.barbers.filter((barber) =>
    isBarberFreeAt(availability, barber.id, time),
  )

export const getBarberTimeList = (
  availability: DayAvailability,
  day: string,
  barberId: string,
) => {
  const now = getBarbershopNow()
  const isToday = day === now.day

  return getBookingTimeList(availability.slotIntervalMinutes).filter(
    (time) =>
      !(isToday && time <= now.time) &&
      isBarberFreeAt(availability, barberId, time),
  )
}
