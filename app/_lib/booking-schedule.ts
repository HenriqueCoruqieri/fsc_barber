import {
  BARBERSHOP_TIMEZONE,
  BOOKING_CLOSING_TIME,
  BOOKING_OPENING_TIME,
  BOOKING_SLOT_INTERVAL_MINUTES,
} from "../_constants/booking"

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number)
  return hours * 60 + minutes
}

const formatTime = (totalMinutes: number) => {
  const hours = String(Math.floor(totalMinutes / 60)).padStart(2, "0")
  const minutes = String(totalMinutes % 60).padStart(2, "0")
  return `${hours}:${minutes}`
}

export const getBookingTimeList = (): string[] => {
  const opening = toMinutes(BOOKING_OPENING_TIME)
  const closing = toMinutes(BOOKING_CLOSING_TIME)
  const times: string[] = []
  for (
    let current = opening;
    current <= closing;
    current += BOOKING_SLOT_INTERVAL_MINUTES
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

export const isWithinBookingSchedule = (date: Date): boolean => {
  if (Number.isNaN(date.getTime())) return false
  if (date.getUTCSeconds() !== 0 || date.getUTCMilliseconds() !== 0) {
    return false
  }

  const parts = barbershopTimeFormatter.formatToParts(date)
  const hours = Number(parts.find((part) => part.type === "hour")?.value)
  const minutes = Number(parts.find((part) => part.type === "minute")?.value)
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return false

  const total = hours * 60 + minutes
  const opening = toMinutes(BOOKING_OPENING_TIME)
  const closing = toMinutes(BOOKING_CLOSING_TIME)

  return (
    total >= opening &&
    total <= closing &&
    (total - opening) % BOOKING_SLOT_INTERVAL_MINUTES === 0
  )
}
