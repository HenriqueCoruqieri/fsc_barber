import { cache } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { z } from "zod"
import { requirePanelMember } from "./get-panel-access"
import { bookableBarberWhere } from "../_lib/bookable-barbers"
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
import type {
  PanelAgenda,
  PanelAgendaBarberChip,
  PanelAgendaBooking,
} from "../_lib/panel-agenda"
import { PANEL_WEEK_DAYS, getPanelBookingStatus } from "../_lib/panel-dashboard"
import { db } from "../_lib/prisma"

const barberParamSchema = z.string().min(1).max(100)

const buildAgendaHref = (day: string, barberId: string | null) => {
  const params = new URLSearchParams({ day })
  if (barberId) params.set("barber", barberId)
  return `?${params.toString()}`
}

export const getPanelAgenda = cache(
  async (
    dayParam: string | undefined,
    barberParam?: string,
  ): Promise<PanelAgenda> => {
    const access = await requirePanelMember()
    const barbershopId = access.barbershopId
    const now = new Date()
    const nowMs = now.getTime()
    const { day: today, time: currentTime } = getBarbershopNow(now)
    const day = dayParam && isValidBarbershopDay(dayParam) ? dayParam : today
    const isToday = day === today
    const selectedDate = barbershopDayToLocalDate(day)
    const dayRange = getBarbershopDayRange(day)

    const isOwner = access.role === "OWNER"

    const [allDayBookings, openingHours, eligibleBarbers] = await Promise.all([
      db.booking.findMany({
        where: {
          barbershopId,
          date: { gte: dayRange.start, lt: dayRange.end },
          ...(isOwner ? {} : { barberId: access.userId }),
        },
        orderBy: { date: "asc" },
        select: {
          id: true,
          date: true,
          priceAtBooking: true,
          user: { select: { name: true } },
          barberId: true,
          barber: { select: { id: true, name: true, image: true } },
          durationAtBooking: true,
          service: { select: { name: true } },
        },
      }),
      db.barbershopOpeningHour.findMany({
        where: { barbershopId },
        select: { weekday: true, opensAt: true, closesAt: true },
      }),
      isOwner
        ? db.user.findMany({
            where: {
              barbershopMember: { is: bookableBarberWhere(barbershopId) },
            },
            select: { id: true, name: true, image: true },
          })
        : Promise.resolve([]),
    ])

    const barberCandidates = new Map<
      string,
      { id: string; name: string; image: string | null }
    >()
    for (const barber of eligibleBarbers) {
      barberCandidates.set(barber.id, {
        id: barber.id,
        name: barber.name?.trim() || "Barbeiro",
        image: barber.image,
      })
    }
    for (const booking of allDayBookings) {
      if (booking.barber && !barberCandidates.has(booking.barber.id)) {
        barberCandidates.set(booking.barber.id, {
          id: booking.barber.id,
          name: booking.barber.name?.trim() || "Barbeiro",
          image: booking.barber.image,
        })
      }
    }
    const sortedBarbers = [...barberCandidates.values()].sort((a, b) =>
      a.name.localeCompare(b.name, "pt-BR"),
    )

    const parsedBarber = barberParamSchema.safeParse(barberParam)
    const selectedBarber =
      isOwner && parsedBarber.success
        ? (barberCandidates.get(parsedBarber.data) ?? null)
        : null
    const selectedBarberId = selectedBarber?.id ?? null

    const dayBookings = selectedBarberId
      ? allDayBookings.filter(
          (booking) => booking.barberId === selectedBarberId,
        )
      : allDayBookings

    const chips: PanelAgendaBarberChip[] = isOwner
      ? sortedBarbers.map((barber) => ({
          id: barber.id,
          name: barber.name,
          image: barber.image,
          initials: getInitials(barber.name),
          href: buildAgendaHref(day, barber.id),
          isActive: barber.id === selectedBarberId,
        }))
      : []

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
      href: buildAgendaHref(weekDay, selectedBarberId),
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
      title: isOwner ? "Agenda" : "Minha agenda",
      previousWeekHref: buildAgendaHref(
        addBarbershopDays(day, -7),
        selectedBarberId,
      ),
      nextWeekHref: buildAgendaHref(
        addBarbershopDays(day, 7),
        selectedBarberId,
      ),
      weekDays,
      chips,
      allBarbersHref: isOwner ? buildAgendaHref(day, null) : null,
      selectedBarberId,
      summaryLabel: `${count} ${count === 1 ? "agendamento" : "agendamentos"} · ${summaryDay}${selectedBarber ? ` · com ${selectedBarber.name}` : ""}`,
      emptyLabel: selectedBarber
        ? `Nenhum agendamento de ${selectedBarber.name} neste dia.`
        : "Nenhum agendamento neste dia",
      hoursLabel: getHoursLabel(getBarbershopWeekday(day)),
      nowTime: showNow ? currentTime : null,
      nowIndex,
      bookings,
    }
  },
)
