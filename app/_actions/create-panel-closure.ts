"use server"

import { revalidatePath } from "next/cache"
import { db } from "../_lib/prisma"
import { getPanelActionAccess } from "../_data/get-panel-access"
import {
  MAX_CLOSURE_CONFLICTS_LISTED,
  MAX_CLOSURE_DAYS_AHEAD,
  PANEL_CLOSURE_ERROR_CODES,
} from "../_constants/closures"
import { NO_BARBER_LABEL } from "../_constants/booking"
import {
  addBarbershopDays,
  barbershopDayToDbDate,
  getBarbershopDay,
  getBarbershopDayRange,
  getBarbershopTime,
  getBarbershopWeekday,
  toMinutes,
} from "../_lib/booking-schedule"
import { formatClosureDay } from "../_lib/barbershop-closures"
import { lockAllBarbershopMembersForUpdate } from "../_lib/lock-barbershop-members"
import {
  panelClosureSchema,
  toPanelClosureData,
} from "../_lib/panel-closure-schemas"
import { buildAgendaHref } from "../_lib/panel-agenda"
import type {
  PanelClosureActionResult,
  PanelClosureConflict,
} from "../_lib/panel-closure"

const DEFAULT_CLIENT_NAME = "Cliente"

export const createPanelClosure = async (
  input: unknown,
): Promise<PanelClosureActionResult> => {
  const access = await getPanelActionAccess({ ownerOnly: true })
  if (!access.ok) {
    return { ok: false, code: PANEL_CLOSURE_ERROR_CODES[access.code] }
  }
  const { barbershopId } = access.access

  const parsed = panelClosureSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, code: PANEL_CLOSURE_ERROR_CODES.INVALID }
  }
  const data = toPanelClosureData(parsed.data)
  const special =
    data.opensAt !== null && data.closesAt !== null
      ? { opensAt: data.opensAt, closesAt: data.closesAt }
      : null

  const now = new Date()
  const today = getBarbershopDay(now)
  const lastDay = addBarbershopDays(today, MAX_CLOSURE_DAYS_AHEAD)
  if (data.startDay < today || data.endDay > lastDay) {
    return { ok: false, code: PANEL_CLOSURE_ERROR_CODES.OUT_OF_RANGE }
  }

  const startDb = barbershopDayToDbDate(data.startDay)
  const endDb = barbershopDayToDbDate(data.endDay)

  const outcome = await db.$transaction(
    async (tx): Promise<PanelClosureActionResult> => {
      await tx.$queryRaw`SELECT 1 FROM "Barbershop" WHERE "id" = ${barbershopId} FOR NO KEY UPDATE`
      await lockAllBarbershopMembersForUpdate(tx, barbershopId)

      const overlapping = await tx.barbershopClosure.count({
        where: {
          barbershopId,
          startDay: { lte: endDb },
          endDay: { gte: startDb },
        },
      })
      if (overlapping > 0) {
        return { ok: false, code: PANEL_CLOSURE_ERROR_CODES.OVERLAPS }
      }

      if (special) {
        const weekly = await tx.barbershopOpeningHour.findUnique({
          where: {
            barbershopId_weekday: {
              barbershopId,
              weekday: getBarbershopWeekday(data.startDay),
            },
          },
          select: { opensAt: true, closesAt: true },
        })
        if (!weekly || weekly.opensAt === null || weekly.closesAt === null) {
          return {
            ok: false,
            code: PANEL_CLOSURE_ERROR_CODES.DAY_ALREADY_CLOSED,
          }
        }
        const reduces =
          special.opensAt >= weekly.opensAt &&
          special.closesAt <= weekly.closesAt &&
          (special.opensAt > weekly.opensAt ||
            special.closesAt < weekly.closesAt)
        if (!reduces) {
          return { ok: false, code: PANEL_CLOSURE_ERROR_CODES.NOT_REDUCING }
        }
      }

      const rangeStart = getBarbershopDayRange(data.startDay).start
      const bookings = await tx.booking.findMany({
        where: {
          barbershopId,
          date: {
            gte: rangeStart.getTime() > now.getTime() ? rangeStart : now,
            lt: getBarbershopDayRange(data.endDay).end,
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
      const conflicts = special
        ? bookings.filter((booking) => {
            const start = toMinutes(getBarbershopTime(booking.date))
            return (
              start < special.opensAt ||
              start + booking.durationAtBooking > special.closesAt
            )
          })
        : bookings

      if (conflicts.length > 0) {
        return {
          ok: false,
          code: PANEL_CLOSURE_ERROR_CODES.HAS_BOOKINGS,
          bookingsCount: conflicts.length,
          bookings: conflicts
            .slice(0, MAX_CLOSURE_CONFLICTS_LISTED)
            .map((booking): PanelClosureConflict => {
              const bookingDay = getBarbershopDay(booking.date)
              return {
                id: booking.id,
                dateLabel: formatClosureDay(bookingDay),
                time: getBarbershopTime(booking.date),
                clientName: booking.user.name?.trim() || DEFAULT_CLIENT_NAME,
                barberName: booking.barber?.name?.trim() || NO_BARBER_LABEL,
                agendaHref: `/panel/agenda${buildAgendaHref(bookingDay, null)}`,
              }
            }),
        }
      }

      await tx.barbershopClosure.create({
        data: {
          barbershopId,
          startDay: startDb,
          endDay: endDb,
          opensAt: data.opensAt,
          closesAt: data.closesAt,
          title: data.title,
        },
        select: { id: true },
      })
      return { ok: true }
    },
  )

  if (outcome.ok) {
    revalidatePath("/panel", "layout")
    revalidatePath("/(client)/barbershops/[id]", "page")
    revalidatePath("/")
  }
  return outcome
}
