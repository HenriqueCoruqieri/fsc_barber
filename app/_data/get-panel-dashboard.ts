import { cache } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { requirePanelMember } from "./get-panel-access"
import { getSession } from "./get-session"
import { PANEL_ROLE_LABELS } from "../_constants/panel"
import { findBlocksForDayRange, toBusySlot } from "../_lib/barber-time-blocks"
import { findClosureForDay } from "../_lib/barbershop-closures"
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
  getEffectiveDayHours,
  formatTime,
  toMinutes,
} from "../_lib/booking-schedule"
import {
  PANEL_WEEK_DAYS,
  getPanelBookingStatus,
  type PanelDashboard,
} from "../_lib/panel-dashboard"
import { DEFAULT_BARBER_NAME, NO_BARBER_LABEL } from "../_constants/booking"
import { isBarberBusyAt } from "../_lib/booking-barbers"
import getInitials from "../_helpers/get-initials"
import capitalize from "../_helpers/capitalize"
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
  const isBarber = access.role === "BARBER"
  const barberScope = isBarber ? { barberId: access.userId } : {}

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
    barberServiceCount,
    closure,
    todayBlocks,
  ] = await Promise.all([
    db.barbershopOpeningHour.findUnique({
      where: { barbershopId_weekday: { barbershopId, weekday } },
      select: { opensAt: true, closesAt: true },
    }),
    db.booking.findMany({
      where: {
        barbershopId,
        date: { gte: todayRange.start, lt: todayRange.end },
        ...barberScope,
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
        service: { select: { name: true } },
      },
    }),
    db.booking.findFirst({
      where: { barbershopId, date: { gt: now }, ...barberScope },
      orderBy: { date: "asc" },
      select: { date: true, service: { select: { name: true } } },
    }),
    db.booking.count({
      where: {
        barbershopId,
        date: { gte: now, lt: sevenDaysEnd },
        ...barberScope,
      },
    }),
    db.booking.findMany({
      where: {
        barbershopId,
        date: { gte: weekRange.start, lt: weekRange.end },
        ...barberScope,
      },
      select: { date: true },
    }),
    db.barbershopService.findMany({
      where: {
        barbershopId,
        ...(isBarber
          ? { barberServices: { some: { memberId: access.memberId } } }
          : {}),
      },
      select: { id: true, name: true, active: true },
    }),
    db.booking.groupBy({
      by: ["serviceId"],
      where: {
        barbershopId,
        date: { gte: monthRange.start, lt: monthRange.end },
        ...barberScope,
      },
      _count: { _all: true },
    }),
    db.barbershopMember.findMany({
      where: isBarber
        ? {
            AND: [bookableBarberWhere(barbershopId), { userId: access.userId }],
          }
        : bookableBarberWhere(barbershopId),
      select: { id: true, userId: true, user: { select: { name: true } } },
    }),
    db.barbershop.findUniqueOrThrow({
      where: { id: barbershopId },
      select: { slotIntervalMinutes: true },
    }),
    isBarber
      ? db.barberService.count({
          where: {
            memberId: access.memberId,
            barbershopId,
            service: { active: true },
          },
        })
      : Promise.resolve(0),
    findClosureForDay(db, barbershopId, today),
    findBlocksForDayRange(db, barbershopId, today, today),
  ])

  const nowMinutes = toMinutes(nowTime)
  const blockBarbers = isBarber
    ? []
    : bookableBarbers
        .map((barber) => ({
          id: barber.userId,
          name: barber.user.name?.trim() || DEFAULT_BARBER_NAME,
        }))
        .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
  const { opensAt, closesAt } = getEffectiveDayHours(openingHour, closure)
  const closureTitle =
    closure && (closure.opensAt === null || opensAt !== null)
      ? closure.title
      : null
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
  const userIdByMember = new Map(
    bookableBarbers.map((barber) => [barber.id, barber.userId]),
  )
  const bookingSlots = todayBookings.flatMap((booking) => {
    if (!booking.barberId) return []
    const start = toMinutes(getBarbershopTime(booking.date))
    return [
      {
        barberId: booking.barberId,
        start,
        end: start + booking.durationAtBooking,
      },
    ]
  })
  const blockSlots = todayBlocks.flatMap((block) => {
    const barberId = userIdByMember.get(block.memberId)
    return barberId ? [toBusySlot(block, barberId)] : []
  })
  const busySlots = [...bookingSlots, ...blockSlots]
  const hasFreeBarber = (time: string) => {
    const minute = toMinutes(time)
    return bookableBarbers.some(
      (barber) => !isBarberBusyAt(busySlots, barber.userId, minute),
    )
  }
  const nextFreeTime =
    isOpen && closesAt !== null && !noBarbers
      ? (getBookingTimeList({
          opensAt,
          closesAt,
          intervalMinutes: barbershop.slotIntervalMinutes,
          durationMinutes: 0,
        }).find((time) => time > nowTime && hasFreeBarber(time)) ?? null)
      : null
  const nextFreeMinute = nextFreeTime ? toMinutes(nextFreeTime) : null
  const freeBarberNames =
    nextFreeMinute !== null && !isBarber
      ? bookableBarbers
          .filter(
            (barber) =>
              !isBarberBusyAt(busySlots, barber.userId, nextFreeMinute),
          )
          .map((barber) => barber.user.name?.trim() || DEFAULT_BARBER_NAME)
          .sort((a, b) => a.localeCompare(b, "pt-BR"))
      : []
  const nextFreeBarbersLabel =
    freeBarberNames.length > 0
      ? `com ${freeBarberNames[0].split(/\s+/)[0]}${
          freeBarberNames.length > 1 ? ` e +${freeBarberNames.length - 1}` : ""
        }`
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
        clientInitials: getInitials(clientName),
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
    canBlock: !isBarber,
    blockBarbers,
    today,
    header: {
      firstName,
      roleLabel: PANEL_ROLE_LABELS[access.role],
      todayLabel: capitalize(todayLabel),
    },
    status: {
      isOpen,
      hoursLabel,
      nextFreeTime,
      nextFreeBarbersLabel,
      closureTitle,
      noBarbers,
    },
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
        label: isBarber ? "Serviços que realizo" : "Serviços ativos",
        value: String(
          isBarber
            ? barberServiceCount
            : services.filter((service) => service.active).length,
        ),
        hint: isBarber ? "ativos para você" : "no catálogo",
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
