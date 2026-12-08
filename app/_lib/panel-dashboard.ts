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
  }
  metrics: PanelMetric[]
  upcoming: {
    id: string
    time: string
    serviceName: string
    clientName: string
    clientInitials: string
    status: PanelBookingStatus
    price: number
  }[]
  week: {
    days: { day: string; label: string; count: number; isToday: boolean }[]
    total: number
  }
  serviceRanking: { serviceId: string; name: string; count: number }[]
}

export const PANEL_BOOKING_STATUS = {
  IN_PROGRESS: { label: "Em atendimento", variant: "default" },
  CONFIRMED: { label: "Confirmado", variant: "outline" },
} as const

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
})

export const formatPanelPrice = (value: number) =>
  currencyFormatter.format(value)
