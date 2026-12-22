import { formatPanelPrice } from "./panel-dashboard"

export interface PanelService {
  id: string
  name: string
  description: string
  imageUrl: string | null
  price: number
  priceLabel: string
  priceInput: string
  durationMinutes: number
  durationLabel: string
  active: boolean
  futureBookingsCount: number
  nextBookingDay: string | null
  memberIds: string[]
}

export interface PanelServiceTeamMember {
  id: string
  name: string
  image: string | null
  initials: string
  takesBookings: boolean
  pending: boolean
}

export interface PanelServices {
  canManage: boolean
  team: PanelServiceTeamMember[]
  summaryLabel: string
  services: PanelService[]
}

export const PANEL_SERVICES_TABS = ["todos", "ativos", "inativos"] as const

export type PanelServicesTab = (typeof PANEL_SERVICES_TABS)[number]

export const isPanelServicesTab = (value: string): value is PanelServicesTab =>
  (PANEL_SERVICES_TABS as readonly string[]).includes(value)

export const normalizeServiceSearch = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim()

export const filterPanelServices = (
  services: PanelService[],
  search: string,
) => {
  const term = normalizeServiceSearch(search)
  if (!term) return services
  return services.filter((service) =>
    normalizeServiceSearch(service.name).includes(term),
  )
}

export const countPanelServicesByTab = (services: PanelService[]) => ({
  todos: services.length,
  ativos: services.filter((service) => service.active).length,
  inativos: services.filter((service) => !service.active).length,
})

export const selectPanelServicesByTab = (
  services: PanelService[],
  tab: PanelServicesTab,
) => {
  const byName = (a: PanelService, b: PanelService) =>
    a.name.localeCompare(b.name, "pt-BR")
  if (tab === "ativos") return services.filter((s) => s.active).sort(byName)
  if (tab === "inativos") return services.filter((s) => !s.active).sort(byName)
  return [...services].sort(
    (a, b) => Number(b.active) - Number(a.active) || byName(a, b),
  )
}

export const buildPanelServicesSummary = (
  services: { price: number; active: boolean }[],
) => {
  const count = `${services.length} ${services.length === 1 ? "serviço" : "serviços"}`
  const active = services.filter((service) => service.active)
  const average = active.length
    ? active.reduce((sum, service) => sum + service.price, 0) / active.length
    : null
  return `${count} · ticket médio ${average === null ? "—" : formatPanelPrice(average)}`
}

export const formatPanelServiceBlockMessage = (count: number) =>
  count === 1
    ? "Este serviço tem 1 reserva futura. Cancele-a na Agenda para desativá-lo."
    : `Este serviço tem ${count} reservas futuras. Cancele-as na Agenda para desativá-lo.`
