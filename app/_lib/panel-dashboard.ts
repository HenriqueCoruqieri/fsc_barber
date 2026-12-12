export interface PanelMetric {
  id: string
  label: string
  value: string
  hint?: string
}

export type PanelBookingStatus = "IN_PROGRESS" | "CONFIRMED"

export interface PanelDashboard {
  header: {
    firstName: string | null
    roleLabel: string
    todayLabel: string
  }
  status: {
    isOpen: boolean
    hoursLabel: string | null
    nextFreeTime: string | null
    noBarbers: boolean
  }
  metrics: PanelMetric[]
  upcoming: {
    id: string
    time: string
    serviceName: string
    clientName: string
    clientInitials: string
    barberName: string
    status: PanelBookingStatus
    price: number
  }[]
  week: {
    days: { day: string; label: string; count: number; isToday: boolean }[]
    total: number
  }
  serviceRanking: {
    serviceId: string
    name: string
    active: boolean
    count: number
  }[]
}

export const PANEL_BOOKING_STATUS = {
  IN_PROGRESS: { label: "Em atendimento", variant: "default" },
  CONFIRMED: { label: "Confirmado", variant: "outline" },
} as const

export const PANEL_WEEK_DAYS = [
  { day: "Segunda", label: "Seg" },
  { day: "Terça", label: "Ter" },
  { day: "Quarta", label: "Qua" },
  { day: "Quinta", label: "Qui" },
  { day: "Sexta", label: "Sex" },
  { day: "Sábado", label: "Sáb" },
  { day: "Domingo", label: "Dom" },
] as const

export const getPanelInitials = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return "?"
  if (words.length === 1) return words[0].charAt(0).toUpperCase()
  return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase()
}

export const getPanelBookingStatus = (
  startMs: number,
  durationMinutes: number,
  nowMs: number,
): PanelBookingStatus | null => {
  if (startMs > nowMs) return "CONFIRMED"
  if (nowMs < startMs + durationMinutes * 60_000) return "IN_PROGRESS"
  return null
}

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
})

export const formatPanelPrice = (value: number) =>
  currencyFormatter.format(value)
