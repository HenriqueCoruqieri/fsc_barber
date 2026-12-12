export interface BookingBarber {
  id: string
  name: string
  image: string | null
  initials: string
}

export interface BusySlot {
  barberId: string
  time: string
}

export interface DayAvailability {
  barbers: BookingBarber[]
  busy: BusySlot[]
}

export const EMPTY_DAY_AVAILABILITY: DayAvailability = { barbers: [], busy: [] }

export const getFreeBarbersAt = (
  availability: DayAvailability,
  time: string,
): BookingBarber[] => {
  const busyIds = new Set(
    availability.busy
      .filter((slot) => slot.time === time)
      .map((slot) => slot.barberId),
  )
  return availability.barbers.filter((barber) => !busyIds.has(barber.id))
}
