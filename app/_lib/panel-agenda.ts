import type { PanelTimeBlockBarber } from "./panel-time-block"

export const buildAgendaHref = (day: string, barberId: string | null) => {
  const params = new URLSearchParams({ day })
  if (barberId) params.set("barber", barberId)
  return `?${params.toString()}`
}

export type PanelAgendaBookingStatus = "DONE" | "IN_PROGRESS" | "CONFIRMED"

export interface PanelAgendaWeekDay {
  day: string
  weekdayLabel: string
  weekdayName: string
  dayNumber: string
  isSelected: boolean
  isToday: boolean
  isClosed: boolean
  href: string
}

export interface PanelAgendaBarberChip {
  id: string
  name: string
  image: string | null
  initials: string
  href: string
  isActive: boolean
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

export interface PanelAgendaBlock {
  id: string
  time: string
  endTime: string
  durationLabel: string
  reason: string
  barberName: string
  barberInitials: string
  canRemove: boolean
  dateLabel: string
}

export interface PanelAgenda {
  day: string
  dayLabel: string
  isToday: boolean
  monthLabel: string
  title: string
  previousWeekHref: string
  nextWeekHref: string
  weekDays: PanelAgendaWeekDay[]
  chips: PanelAgendaBarberChip[]
  allBarbersHref: string | null
  selectedBarberId: string | null
  summaryLabel: string
  emptyLabel: string
  hoursLabel: string | null
  closureLabel: string | null
  nowTime: string | null
  nowIndex: number | null
  bookings: PanelAgendaBooking[]
  blocks: PanelAgendaBlock[]
  blockBarbers: PanelTimeBlockBarber[]
  canBlock: boolean
}

export const PANEL_AGENDA_BOOKING_STATUS = {
  DONE: { label: "Concluído", variant: "secondary" },
  IN_PROGRESS: { label: "Em atendimento", variant: "secondary" },
  CONFIRMED: { label: "Confirmado", variant: "outline" },
} as const
