import { cache } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { requirePanelMember } from "./get-panel-access"
import {
  addBarbershopDays,
  barbershopDayToLocalDate,
  formatTime,
  getBarbershopDayRange,
  getBarbershopNow,
  getBarbershopTime,
  getBarbershopWeekDays,
  getBarbershopWeekday,
  isValidBarbershopDay,
  toMinutes,
} from "../_lib/booking-schedule"
import { NO_BARBER_LABEL } from "../_constants/booking"
import getInitials from "../_helpers/get-initials"
import capitalize from "../_helpers/capitalize"
import formatDuration from "../_helpers/format-duration"
import type { PanelAgenda, PanelAgendaBooking } from "../_lib/panel-agenda"
import { PANEL_WEEK_DAYS, getPanelBookingStatus } from "../_lib/panel-dashboard"
import { db } from "../_lib/prisma"

export const getPanelAgenda = cache(
  async (dayParam: string | undefined): Promise<PanelAgenda> => {
    const access = await requirePanelMember()
    const barbershopId = access.barbershopId
    const now = new Date()
    const nowMs = now.getTime()
    const { day: today, time: currentTime } = getBarbershopNow(now)
    const day = dayParam && isValidBarbershopDay(dayParam) ? dayParam : today
    const isToday = day === today
    const selectedDate = barbershopDayToLocalDate(day)
    const dayRange = getBarbershopDayRange(day)

    const [dayBookings, openingHours] = await Promise.all([
      db.booking.findMany({
        where: {
          barbershopId,
          date: { gte: dayRange.start, lt: dayRange.end },
        },
        orderBy: { date: "asc" },
        select: {
          id: true,
          date: true,
          priceAtBooking: true,
          user: { select: { name: true } },
          barber: { select: { name: true } },
          durationAtBooking: true,
          service: { select: { name: true } },
        },
      }),
      db.barbershopOpeningHour.findMany({
        where: { barbershopId },
        select: { weekday: true, opensAt: true, closesAt: true },
      }),
    ])

    const dateLabel = capitalize(
      format(selectedDate, "EEEE, dd 'de' MMMM", { locale: ptBR }),
    )

    const bookings: PanelAgendaBooking[] = dayBookings.map((booking) => {
      const startMs = booking.date.getTime()
      const durationMinutes = booking.durationAtBooking
      const time = getBarbershopTime(booking.date)
      const clientName = booking.user.name?.trim() || "Cliente"
      return {
        id: booking.id,
        time,
        endTime: formatTime((toMinutes(time) + durationMinutes) % (24 * 60)),
        durationLabel: formatDuration(durationMinutes),
        serviceName: booking.service.name,
        clientName,
        clientInitials: getInitials(clientName),
        barberName: booking.barber?.name?.trim() || NO_BARBER_LABEL,
        status:
          getPanelBookingStatus(startMs, durationMinutes, nowMs) ?? "DONE",
        price: Number(booking.priceAtBooking),
        dateLabel,
        canCancel: access.role === "OWNER" && startMs > nowMs,
      }
    })

    const hoursByWeekday = new Map(
      openingHours.map((hour) => [hour.weekday, hour]),
    )
    const getHoursLabel = (weekday: number) => {
      const hour = hoursByWeekday.get(weekday)
      if (!hour || hour.opensAt === null || hour.closesAt === null) return null
      return `${formatTime(hour.opensAt)} – ${formatTime(hour.closesAt)}`
    }

    const weekDays = getBarbershopWeekDays(day).map((weekDay, index) => ({
      day: weekDay,
      weekdayLabel: PANEL_WEEK_DAYS[index].label,
      weekdayName: PANEL_WEEK_DAYS[index].day,
      dayNumber: String(Number(weekDay.slice(8, 10))),
      isSelected: weekDay === day,
      isToday: weekDay === today,
      isClosed: getHoursLabel(getBarbershopWeekday(weekDay)) === null,
    }))

    const count = bookings.length
    const summaryDay = format(selectedDate, "EEE, dd/MM", { locale: ptBR })
    const firstFutureIndex = dayBookings.findIndex(
      (booking) => booking.date.getTime() > nowMs,
    )
    const showNow = isToday && count > 0
    const nowIndex = showNow
      ? firstFutureIndex === -1
        ? count
        : firstFutureIndex
      : null

    return {
      day,
      dayLabel: format(selectedDate, "EEEE, d 'de' MMMM", { locale: ptBR }),
      isToday,
      monthLabel: capitalize(
        format(selectedDate, "MMMM yyyy", { locale: ptBR }),
      ),
      previousWeekDay: addBarbershopDays(day, -7),
      nextWeekDay: addBarbershopDays(day, 7),
      weekDays,
      summaryLabel: `${count} ${count === 1 ? "agendamento" : "agendamentos"} · ${summaryDay}`,
      hoursLabel: getHoursLabel(getBarbershopWeekday(day)),
      nowTime: showNow ? currentTime : null,
      nowIndex,
      bookings,
    }
  },
)
