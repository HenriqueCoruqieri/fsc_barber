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

export const normalizePanelPhoneDigits = (value: string) =>
  value.replace(/\D/g, "")

export const formatPanelPhone = (digits: string) => {
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  }
  return digits
}

export const isValidPanelPhone = (value: string) => {
  const digits = normalizePanelPhoneDigits(value)
  return digits.length === 10 || digits.length === 11
}
