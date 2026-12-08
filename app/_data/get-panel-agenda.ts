import { cache } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { requirePanelMember } from "./get-panel-access"
import {
  addBarbershopDays,
  barbershopDateTimeToDate,
  barbershopDayToLocalDate,
  formatTime,
  getBarbershopNow,
  getBarbershopTime,
  getBarbershopWeekDays,
  getBarbershopWeekday,
  isValidBarbershopDay,
  toMinutes,
} from "../_lib/booking-schedule"
import {
  formatPanelDuration,
  type PanelAgenda,
  type PanelAgendaBookingStatus,
} from "../_lib/panel-agenda"
import { PANEL_WEEK_DAYS, getPanelInitials } from "../_lib/panel-dashboard"

interface MockBooking {
  id: string
  offsetMinutes: number
  durationMinutes: number
  clientName: string
  serviceName: string
  price: number
}

const MOCK_BOOKINGS: MockBooking[] = [
  {
    id: "mock-1",
    offsetMinutes: -240,
    durationMinutes: 30,
    clientName: "Carlos Almeida",
    serviceName: "Corte de Cabelo",
    price: 45,
  },
  {
    id: "mock-2",
    offsetMinutes: -120,
    durationMinutes: 60,
    clientName: "Marina",
    serviceName: "Barba e Cabelo",
    price: 80,
  },
  {
    id: "mock-3",
    offsetMinutes: -10,
    durationMinutes: 30,
    clientName: "João Pedro Souza",
    serviceName: "Barba",
    price: 35,
  },
  {
    id: "mock-4",
    offsetMinutes: 60,
    durationMinutes: 45,
    clientName: "Rafael Lima",
    serviceName: "Corte de Cabelo",
    price: 45,
  },
  {
    id: "mock-5",
    offsetMinutes: 150,
    durationMinutes: 90,
    clientName: "Ana Beatriz Costa",
    serviceName: "Hidratação",
    price: 120,
  },
]

const MOCK_CLOSED_WEEKDAYS = [0, 3]
const MOCK_OPENS_AT = 8 * 60
const MOCK_CLOSES_AT = 18 * 60
const DEFAULT_BASE_MINUTES = 12 * 60

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1)

export const getPanelAgenda = cache(
  async (dayParam: string | undefined): Promise<PanelAgenda> => {
    const access = await requirePanelMember()
    const now = new Date()
    const nowMs = now.getTime()
    const { day: today, time: nowTime } = getBarbershopNow(now)
    const day = dayParam && isValidBarbershopDay(dayParam) ? dayParam : today
    const isToday = day === today
    const selectedDate = barbershopDayToLocalDate(day)

    const baseMinutes = isToday
      ? Math.floor(toMinutes(nowTime) / 5) * 5
      : DEFAULT_BASE_MINUTES
    const dateLabel = capitalize(
      format(selectedDate, "EEEE, dd 'de' MMMM", { locale: ptBR }),
    )

    const bookings = MOCK_BOOKINGS.flatMap((mock) => {
      const startMinutes = baseMinutes + mock.offsetMinutes
      if (startMinutes < 0 || startMinutes >= 24 * 60) return []
      const time = formatTime(startMinutes)
      const startMs = barbershopDateTimeToDate(day, time).getTime()
      let status: PanelAgendaBookingStatus = "DONE"
      if (startMs > nowMs) status = "CONFIRMED"
      else if (nowMs < startMs + mock.durationMinutes * 60_000) {
        status = "IN_PROGRESS"
      }
      return [
        {
          startMs,
          booking: {
            id: mock.id,
            time,
            endTime: formatTime(
              (startMinutes + mock.durationMinutes) % (24 * 60),
            ),
            durationLabel: formatPanelDuration(mock.durationMinutes),
            serviceName: mock.serviceName,
            clientName: mock.clientName,
            clientInitials: getPanelInitials(mock.clientName),
            status,
            price: mock.price,
            dateLabel,
            canCancel: access.role === "OWNER" && startMs > nowMs,
          },
        },
      ]
    })

    const isClosedWeekday = (weekday: number) =>
      MOCK_CLOSED_WEEKDAYS.includes(weekday)

    const weekDays = getBarbershopWeekDays(day).map((weekDay, index) => ({
      day: weekDay,
      weekdayLabel: PANEL_WEEK_DAYS[index].label,
      weekdayName: PANEL_WEEK_DAYS[index].day,
      dayNumber: String(Number(weekDay.slice(8, 10))),
      isSelected: weekDay === day,
      isToday: weekDay === today,
      isClosed: isClosedWeekday(getBarbershopWeekday(weekDay)),
    }))

    const isSelectedClosed = isClosedWeekday(getBarbershopWeekday(day))
    const count = bookings.length
    const summaryDay = format(selectedDate, "EEE, dd/MM", { locale: ptBR })
    const nowIndex =
      isToday && count > 0
        ? (() => {
            const index = bookings.findIndex((item) => item.startMs > nowMs)
            return index === -1 ? count : index
          })()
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
      hoursLabel: isSelectedClosed
        ? null
        : `${formatTime(MOCK_OPENS_AT)} – ${formatTime(MOCK_CLOSES_AT)}`,
      nowTime: nowIndex === null ? null : getBarbershopTime(now),
      nowIndex,
      bookings: bookings.map((item) => item.booking),
    }
  },
)
