import { DEFAULT_BOOKING_SLOT_INTERVAL_MINUTES } from "../_constants/booking"
import { toMinutes } from "./booking-schedule"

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

export const getFreeBarbersAt = (
  availability: DayAvailability,
  time: string,
): BookingBarber[] => {
  const start = toMinutes(time)
  const end =
    start +
    availability.serviceDurationMinutes +
    availability.slotIntervalMinutes
  const busyIds = new Set(
    availability.busy
      .filter((slot) => overlaps(start, end, slot.start, slot.end))
      .map((slot) => slot.barberId),
  )
  return availability.barbers.filter((barber) => !busyIds.has(barber.id))
}
