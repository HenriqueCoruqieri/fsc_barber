export type PanelAgendaBookingStatus = "DONE" | "IN_PROGRESS" | "CONFIRMED"

export interface PanelAgendaWeekDay {
  day: string
  weekdayLabel: string
  weekdayName: string
  dayNumber: string
  isSelected: boolean
  isToday: boolean
  isClosed: boolean
}

export interface PanelAgendaBooking {
  id: string
  time: string
  endTime: string
  durationLabel: string
  serviceName: string
  clientName: string
  clientInitials: string
  barberName: string
  status: PanelAgendaBookingStatus
  price: number
  dateLabel: string
  canCancel: boolean
}

export interface PanelAgenda {
  day: string
  dayLabel: string
  isToday: boolean
  monthLabel: string
  previousWeekDay: string
  nextWeekDay: string
  weekDays: PanelAgendaWeekDay[]
  summaryLabel: string
  hoursLabel: string | null
  nowTime: string | null
  nowIndex: number | null
  bookings: PanelAgendaBooking[]
}

export const PANEL_AGENDA_BOOKING_STATUS = {
  DONE: { label: "Concluído", variant: "secondary" },
  IN_PROGRESS: { label: "Em atendimento", variant: "secondary" },
  CONFIRMED: { label: "Confirmado", variant: "outline" },
} as const

export const formatPanelDuration = (minutes: number) => {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  if (rest === 0) return `${hours} h`
  return `${hours} h ${rest} min`
}
