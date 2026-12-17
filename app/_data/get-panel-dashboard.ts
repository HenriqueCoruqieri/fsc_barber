import { cache } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { requirePanelMember } from "./get-panel-access"
import { getSession } from "./get-session"
import { PANEL_ROLE_LABELS } from "../_constants/panel"
import {
  barbershopDayToLocalDate,
  getBarbershopDay,
  getBarbershopDayRange,
  getBarbershopMonthRange,
  getBarbershopNow,
  getBarbershopTime,
  getBarbershopWeekDays,
  getBarbershopWeekRange,
  getBarbershopWeekday,
  getBookingTimeList,
  formatTime,
  toMinutes,
} from "../_lib/booking-schedule"
import {
  PANEL_WEEK_DAYS,
  getPanelBookingStatus,
  getPanelInitials,
  type PanelDashboard,
} from "../_lib/panel-dashboard"
import {
  DEFAULT_BOOKING_SLOT_INTERVAL_MINUTES,
  NO_BARBER_LABEL,
} from "../_constants/booking"
import { isBarberBusyAt } from "../_lib/booking-barbers"
import capitalize from "../_lib/capitalize"
import { bookableBarberWhere } from "../_lib/bookable-barbers"
import { db } from "../_lib/prisma"

const DAY_IN_MS = 24 * 60 * 60 * 1000

export const getPanelDashboard = cache(async (): Promise<PanelDashboard> => {
  const access = await requirePanelMember()
  const session = await getSession()
  const firstName = session?.user?.name?.trim().split(/\s+/)[0] || null

  const barbershopId = access.barbershopId
  const now = new Date()
  const nowMs = now.getTime()
  const { day: today, time: nowTime } = getBarbershopNow(now)
  const weekday = getBarbershopWeekday(today)
  const todayRange = getBarbershopDayRange(today)
  const weekRange = getBarbershopWeekRange(today)
  const monthRange = getBarbershopMonthRange(today)
  const weekDays = getBarbershopWeekDays(today)
  const sevenDaysEnd = new Date(nowMs + 7 * DAY_IN_MS)

  const [
    openingHour,
    todayBookings,
    nextBooking,
    next7DaysCount,
    weekBookings,
    services,
    monthGroups,
    bookableBarbers,
    barbershop,
  ] = await Promise.all([
    db.barbershopOpeningHour.findUnique({
      where: { barbershopId_weekday: { barbershopId, weekday } },
      select: { opensAt: true, closesAt: true },
    }),
    db.booking.findMany({
      where: {
        barbershopId,
        date: { gte: todayRange.start, lt: todayRange.end },
      },
      orderBy: { date: "asc" },
      select: {
        id: true,
        date: true,
        priceAtBooking: true,
        barberId: true,
        user: { select: { name: true } },
        barber: { select: { name: true } },
        durationAtBooking: true,
        bufferAtBooking: true,
        service: { select: { name: true } },
      },
    }),
    db.booking.findFirst({
      where: { barbershopId, date: { gt: now } },
      orderBy: { date: "asc" },
      select: { date: true, service: { select: { name: true } } },
    }),
    db.booking.count({
      where: { barbershopId, date: { gte: now, lt: sevenDaysEnd } },
    }),
    db.booking.findMany({
      where: {
        barbershopId,
        date: { gte: weekRange.start, lt: weekRange.end },
      },
      select: { date: true },
    }),
    db.barbershopService.findMany({
      where: { barbershopId },
      select: { id: true, name: true, active: true },
    }),
    db.booking.groupBy({
      by: ["serviceId"],
      where: {
        barbershopId,
        date: { gte: monthRange.start, lt: monthRange.end },
      },
      _count: { _all: true },
    }),
    db.barbershopMember.findMany({
      where: bookableBarberWhere(barbershopId),
      select: { userId: true },
    }),
    db.barbershop.findUnique({
      where: { id: barbershopId },
      select: { slotIntervalMinutes: true },
    }),
  ])

  const nowMinutes = toMinutes(nowTime)
  const opensAt = openingHour?.opensAt ?? null
  const closesAt = openingHour?.closesAt ?? null
  const isOpen =
    opensAt !== null &&
    closesAt !== null &&
    nowMinutes >= opensAt &&
    nowMinutes < closesAt
  const hoursLabel =
    opensAt !== null && closesAt !== null
      ? `${formatTime(opensAt)} – ${formatTime(closesAt)}`
      : null

  const noBarbers = bookableBarbers.length === 0
  const busySlots = todayBookings.flatMap((booking) => {
    if (!booking.barberId) return []
    const start = toMinutes(getBarbershopTime(booking.date))
    return [
      {
        barberId: booking.barberId,
        start,
        end: start + booking.durationAtBooking + booking.bufferAtBooking,
      },
    ]
  })
  const hasFreeBarber = (time: string) => {
    const minute = toMinutes(time)
    return bookableBarbers.some(
      (barber) => !isBarberBusyAt(busySlots, barber.userId, minute),
    )
  }
  const nextFreeTime =
    isOpen && closesAt !== null && !noBarbers
      ? (getBookingTimeList(
          barbershop?.slotIntervalMinutes ??
            DEFAULT_BOOKING_SLOT_INTERVAL_MINUTES,
        ).find(
          (time) =>
            time > nowTime && toMinutes(time) < closesAt && hasFreeBarber(time),
        ) ?? null)
      : null

  const upcoming = todayBookings.flatMap((booking) => {
    const status = getPanelBookingStatus(
      booking.date.getTime(),
      booking.durationAtBooking,
      nowMs,
    )
    if (!status) return []
    const clientName = booking.user.name?.trim() || "Cliente"
    return [
      {
        id: booking.id,
        time: getBarbershopTime(booking.date),
        serviceName: booking.service.name,
        clientName,
        clientInitials: getPanelInitials(clientName),
        barberName: booking.barber?.name?.trim() || NO_BARBER_LABEL,
        status,
        price: Number(booking.priceAtBooking),
      },
    ]
  })

  const countByDay = new Map<string, number>()
  for (const booking of weekBookings) {
    const day = getBarbershopDay(booking.date)
    countByDay.set(day, (countByDay.get(day) ?? 0) + 1)
  }
  const weekDaysData = weekDays.map((day, index) => ({
    day: PANEL_WEEK_DAYS[index].day,
    label: PANEL_WEEK_DAYS[index].label,
    count: countByDay.get(day) ?? 0,
    isToday: day === today,
  }))

  const monthCounts = new Map(
    monthGroups.map((group) => [group.serviceId, group._count._all]),
  )
  const serviceRanking = services
    .map((service) => ({
      serviceId: service.id,
      name: service.name,
      active: service.active,
      count: monthCounts.get(service.id) ?? 0,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "pt-BR"))

  let nextBookingHint = "Nenhum agendado"
  if (nextBooking) {
    const nextBookingDay = getBarbershopDay(nextBooking.date)
    const dayLabel =
      nextBookingDay === today
        ? "Hoje"
        : format(barbershopDayToLocalDate(nextBookingDay), "dd/MM")
    nextBookingHint = `${dayLabel} · ${nextBooking.service.name}`
  }

  const todayLabel = format(
    barbershopDayToLocalDate(today),
    "EEEE, dd 'de' MMMM",
    { locale: ptBR },
  )

  return {
    header: {
      firstName,
      roleLabel: PANEL_ROLE_LABELS[access.role],
      todayLabel: capitalize(todayLabel),
    },
    status: { isOpen, hoursLabel, nextFreeTime, noBarbers },
    metrics: [
      {
        id: "today",
        label: "Agendamentos hoje",
        value: String(todayBookings.length),
        hint: `${upcoming.length} ${upcoming.length === 1 ? "restante" : "restantes"}`,
      },
      {
        id: "next",
        label: "Próximo agendamento",
        value: nextBooking ? getBarbershopTime(nextBooking.date) : "—",
        hint: nextBookingHint,
      },
      {
        id: "week",
        label: "Próximos 7 dias",
        value: String(next7DaysCount),
        hint: "a partir de agora",
      },
      {
        id: "services",
        label: "Serviços ativos",
        value: String(services.filter((service) => service.active).length),
        hint: "no catálogo",
      },
    ],
    upcoming,
    week: {
      days: weekDaysData,
      total: weekDaysData.reduce((sum, day) => sum + day.count, 0),
    },
    serviceRanking,
  }
})
