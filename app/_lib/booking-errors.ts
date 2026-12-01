import { Prisma } from "@prisma/client"

const BOOKING_SLOT_INDEX_NAME = "Booking_barbershopId_date_key"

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
  const hasFields = target.includes("barbershopId") && target.includes("date")
  const hasIndexName = target.some((item) =>
    item.includes(BOOKING_SLOT_INDEX_NAME),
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
