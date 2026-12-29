"use server"

import { getServerSession } from "next-auth"
import { z } from "zod"
import { authOptions } from "../_lib/auth"
import { bookableBarberWhere } from "../_lib/bookable-barbers"
import {
  EMPTY_DAY_AVAILABILITY,
  type DayAvailability,
} from "../_lib/booking-barbers"
import {
  getBarbershopDayRange,
  getBarbershopTime,
  getBarbershopWeekday,
  getEffectiveDayHours,
  isValidBarbershopDay,
  toMinutes,
} from "../_lib/booking-schedule"
import { findBlocksForDayRange, toBusySlot } from "../_lib/barber-time-blocks"
import { findClosureForDay } from "../_lib/barbershop-closures"
import { DEFAULT_BARBER_NAME } from "../_constants/booking"
import getInitials from "../_helpers/get-initials"
import { db } from "../_lib/prisma"

const getBookingsSchema = z.object({
  serviceId: z.uuid("Serviço inválido"),
  day: z.string().refine(isValidBarbershopDay, "Data inválida"),
})

interface GetBookingsProps {
  serviceId: string
  day: string
}

export const getBookings = async (
  input: GetBookingsProps,
): Promise<DayAvailability> => {
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id
  if (!userId) {
    return EMPTY_DAY_AVAILABILITY
  }

  const parsed = getBookingsSchema.safeParse(input)
  if (!parsed.success) {
    throw new Error("Dados inválidos")
  }
  const { day, serviceId } = parsed.data
  const { start, end } = getBarbershopDayRange(day)

  const service = await db.barbershopService.findUnique({
    where: { id: serviceId },
    select: {
      barbershopId: true,
      durationMinutes: true,
      barbershop: {
        select: {
          slotIntervalMinutes: true,
          minBookingLeadMinutes: true,
          bookingWindowDays: true,
        },
      },
    },
  })
  if (!service) {
    return EMPTY_DAY_AVAILABILITY
  }

  const [openingHour, closure] = await Promise.all([
    db.barbershopOpeningHour.findUnique({
      where: {
        barbershopId_weekday: {
          barbershopId: service.barbershopId,
          weekday: getBarbershopWeekday(day),
        },
      },
      select: { opensAt: true, closesAt: true },
    }),
    findClosureForDay(db, service.barbershopId, day),
  ])
  const { opensAt, closesAt } = getEffectiveDayHours(openingHour, closure)
  const { slotIntervalMinutes, minBookingLeadMinutes, bookingWindowDays } =
    service.barbershop
  if (opensAt === null || closesAt === null) {
    return {
      barbers: [],
      busy: [],
      slotIntervalMinutes,
      serviceDurationMinutes: service.durationMinutes,
      minBookingLeadMinutes,
      bookingWindowDays,
      opensAt: null,
      closesAt: null,
      closed: true,
    }
  }

  const [members, bookings, blocks] = await Promise.all([
    db.barbershopMember.findMany({
      where: bookableBarberWhere(service.barbershopId, serviceId),
      select: {
        id: true,
        user: { select: { id: true, name: true, image: true } },
      },
    }),
    db.booking.findMany({
      where: {
        date: { gte: start, lt: end },
        barbershopId: service.barbershopId,
        barberId: { not: null },
      },
      select: {
        barberId: true,
        date: true,
        durationAtBooking: true,
      },
    }),
    findBlocksForDayRange(db, service.barbershopId, day, day),
  ])

  const barbers = members
    .map(({ user }) => {
      const name = user.name?.trim() || DEFAULT_BARBER_NAME
      return {
        id: user.id,
        name,
        image: user.image,
        initials: getInitials(name),
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))

  const userIdByMember = new Map(
    members.map((member) => [member.id, member.user.id]),
  )
  const blockSlots = blocks.flatMap((block) => {
    const barberId = userIdByMember.get(block.memberId)
    return barberId ? [toBusySlot(block, barberId)] : []
  })

  const bookingSlots = bookings.flatMap((booking) => {
    if (!booking.barberId) return []
    const startMinute = toMinutes(getBarbershopTime(booking.date))
    return [
      {
        barberId: booking.barberId,
        start: startMinute,
        end: startMinute + booking.durationAtBooking,
      },
    ]
  })
  const busy = [...bookingSlots, ...blockSlots]

  return {
    barbers,
    busy,
    slotIntervalMinutes,
    serviceDurationMinutes: service.durationMinutes,
    minBookingLeadMinutes,
    bookingWindowDays,
    opensAt,
    closesAt,
    closed: false,
  }
}
