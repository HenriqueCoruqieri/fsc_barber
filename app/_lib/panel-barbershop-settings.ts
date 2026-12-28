export interface PanelBarbershopOpeningDay {
  weekday: number
  label: string
  open: boolean
  opensAt: string
  closesAt: string
}

export interface PanelBarbershopSettings {
  barbershopId: string
  name: string
  description: string
  address: string
  imageUrl: string
  phones: string[]
  slotIntervalMinutes: number
  minBookingLeadMinutes: number
  bookingWindowDays: number
  cancellationDeadlineMinutes: number
  openingDays: PanelBarbershopOpeningDay[]
}

export const PANEL_BARBERSHOP_WEEKDAYS = [
  { weekday: 1, label: "Segunda" },
  { weekday: 2, label: "Terça" },
  { weekday: 3, label: "Quarta" },
  { weekday: 4, label: "Quinta" },
  { weekday: 5, label: "Sexta" },
  { weekday: 6, label: "Sábado" },
  { weekday: 0, label: "Domingo" },
] as const

export const PANEL_BARBERSHOP_DEFAULT_OPENS_AT = "08:00"
export const PANEL_BARBERSHOP_DEFAULT_CLOSES_AT = "18:00"

export const PANEL_BARBERSHOP_TIME_OPTIONS: string[] = Array.from(
  { length: 96 },
  (_, index) => {
    const minutes = index * 15
    const hours = String(Math.floor(minutes / 60)).padStart(2, "0")
    const rest = String(minutes % 60).padStart(2, "0")
    return `${hours}:${rest}`
  },
)
