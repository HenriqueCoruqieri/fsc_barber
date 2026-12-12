import { Prisma } from "@prisma/client"

const BOOKING_SLOT_INDEX_NAMES = [
  "Booking_barberId_date_key",
  "Booking_barbershopId_date_key",
]

const toStringList = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string")
  }
  return typeof value === "string" ? [value] : []
}

export const isSlotTakenError = (error: unknown): boolean => {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== "P2002"
  ) {
    return false
  }
  const target = toStringList(error.meta?.target)
  const hasFields =
    target.includes("date") &&
    (target.includes("barberId") || target.includes("barbershopId"))
  const hasIndexName = target.some((item) =>
    BOOKING_SLOT_INDEX_NAMES.some((name) => item.includes(name)),
  )
  return hasFields || hasIndexName
}

export const isServiceNotFoundError = (error: unknown): boolean => {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== "P2003"
  ) {
    return false
  }
  return [
    ...toStringList(error.meta?.field_name),
    ...toStringList(error.meta?.constraint),
  ].some((item) => item.includes("serviceId"))
}
