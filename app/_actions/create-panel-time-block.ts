"use server"

import { revalidatePath } from "next/cache"
import { db } from "../_lib/prisma"
import { getPanelActionAccess } from "../_data/get-panel-access"
import {
  MAX_CLOSURE_CONFLICTS_LISTED,
  MAX_CLOSURE_DAYS_AHEAD,
} from "../_constants/closures"
import {
  CLOSED_DAY_BLOCK_MESSAGE,
  PANEL_TIME_BLOCK_ERROR_CODES,
} from "../_constants/time-blocks"
import { bookableBarberWhere } from "../_lib/bookable-barbers"
import { overlaps } from "../_lib/booking-barbers"
import {
  addBarbershopDays,
  barbershopDayToDbDate,
  formatTime,
  getBarbershopDay,
  getBarbershopDayRange,
  getBarbershopTime,
  getBarbershopWeekday,
  getEffectiveDayHours,
  toMinutes,
} from "../_lib/booking-schedule"
import {
  findClosureForDay,
  toPanelClosureConflict,
} from "../_lib/barbershop-closures"
import { findBarberBlocksForDay } from "../_lib/barber-time-blocks"
import {
  panelTimeBlockSchema,
  toPanelTimeBlockData,
} from "../_lib/panel-time-block-schemas"
import type { PanelTimeBlockActionResult } from "../_lib/panel-time-block"

export const createPanelTimeBlock = async (
  input: unknown,
): Promise<PanelTimeBlockActionResult> => {
  const access = await getPanelActionAccess({ ownerOnly: true })
  if (!access.ok) {
    return { ok: false, code: PANEL_TIME_BLOCK_ERROR_CODES[access.code] }
  }
  const { barbershopId } = access.access

  const parsed = panelTimeBlockSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, code: PANEL_TIME_BLOCK_ERROR_CODES.INVALID }
  }
  const data = toPanelTimeBlockData(parsed.data)

  const now = new Date()
  const today = getBarbershopDay(now)
  if (
    data.day < today ||
    data.day > addBarbershopDays(today, MAX_CLOSURE_DAYS_AHEAD)
  ) {
    return { ok: false, code: PANEL_TIME_BLOCK_ERROR_CODES.OUT_OF_RANGE }
  }
  if (
    data.day === today &&
    data.startMinute <= toMinutes(getBarbershopTime(now))
  ) {
    return { ok: false, code: PANEL_TIME_BLOCK_ERROR_CODES.PAST_TIME }
  }

  const eligibleWhere = {
    userId: data.barberId,
    ...bookableBarberWhere(barbershopId),
  }

  const outcome = await db.$transaction(
    async (tx): Promise<PanelTimeBlockActionResult> => {
      const member = await tx.barbershopMember.findFirst({
        where: eligibleWhere,
        select: { id: true },
      })
      if (!member) {
        return {
          ok: false,
          code: PANEL_TIME_BLOCK_ERROR_CODES.BARBER_UNAVAILABLE,
        }
      }

      await tx.$queryRaw`SELECT 1 FROM "BarbershopMember" WHERE "id" = ${member.id} AND "barbershopId" = ${barbershopId} FOR UPDATE`
      const stillEligible = await tx.barbershopMember.count({
        where: { id: member.id, ...eligibleWhere },
      })
      if (stillEligible === 0) {
        return {
          ok: false,
          code: PANEL_TIME_BLOCK_ERROR_CODES.BARBER_UNAVAILABLE,
        }
      }

      const [weekly, closure] = await Promise.all([
        tx.barbershopOpeningHour.findUnique({
          where: {
            barbershopId_weekday: {
              barbershopId,
              weekday: getBarbershopWeekday(data.day),
            },
          },
          select: { opensAt: true, closesAt: true },
        }),
        findClosureForDay(tx, barbershopId, data.day),
      ])
      const hours = getEffectiveDayHours(weekly, closure)
      if (hours.opensAt === null || hours.closesAt === null) {
        return {
          ok: false,
          code: PANEL_TIME_BLOCK_ERROR_CODES.OUTSIDE_HOURS,
          message: CLOSED_DAY_BLOCK_MESSAGE,
        }
      }
      if (data.startMinute < hours.opensAt || data.endMinute > hours.closesAt) {
        return {
          ok: false,
          code: PANEL_TIME_BLOCK_ERROR_CODES.OUTSIDE_HOURS,
          message: `O bloqueio precisa ficar dentro do horário de funcionamento do dia (${formatTime(hours.opensAt)} – ${formatTime(hours.closesAt)}).`,
        }
      }

      const sameDayBlocks = await findBarberBlocksForDay(
        tx,
        member.id,
        data.day,
      )
      const overlapsBlock = sameDayBlocks.some((block) =>
        overlaps(
          data.startMinute,
          data.endMinute,
          block.startMinute,
          block.endMinute,
        ),
      )
      if (overlapsBlock) {
        return { ok: false, code: PANEL_TIME_BLOCK_ERROR_CODES.OVERLAPS }
      }

      const dayRange = getBarbershopDayRange(data.day)
      const bookings = await tx.booking.findMany({
        where: {
          barbershopId,
          barberId: data.barberId,
          date: {
            gte:
              dayRange.start.getTime() > now.getTime() ? dayRange.start : now,
            lt: dayRange.end,
          },
        },
        orderBy: { date: "asc" },
        select: {
          id: true,
          date: true,
          durationAtBooking: true,
          user: { select: { name: true } },
          barber: { select: { name: true } },
        },
      })
      const conflicts = bookings.filter((booking) => {
        const start = toMinutes(getBarbershopTime(booking.date))
        return overlaps(
          data.startMinute,
          data.endMinute,
          start,
          start + booking.durationAtBooking,
        )
      })
      if (conflicts.length > 0) {
        return {
          ok: false,
          code: PANEL_TIME_BLOCK_ERROR_CODES.HAS_BOOKINGS,
          bookingsCount: conflicts.length,
          bookings: conflicts
            .slice(0, MAX_CLOSURE_CONFLICTS_LISTED)
            .map(toPanelClosureConflict),
        }
      }

      await tx.barberTimeBlock.create({
        data: {
          barbershopId,
          memberId: member.id,
          day: barbershopDayToDbDate(data.day),
          startMinute: data.startMinute,
          endMinute: data.endMinute,
          reason: data.reason,
        },
        select: { id: true },
      })
      return { ok: true }
    },
  )

  if (outcome.ok) {
    revalidatePath("/panel", "layout")
    revalidatePath("/(client)/barbershops/[id]", "page")
  }
  return outcome
}
