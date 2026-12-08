export const PANEL_HOME_PATH = "/panel"

export const PANEL_ROLE_LABELS = {
  OWNER: "Admin",
  BARBER: "Barbeiro",
} as const

export const PANEL_CANCEL_BOOKING_ERROR_CODES = {
  UNAUTHENTICATED: "UNAUTHENTICATED",
  FORBIDDEN: "FORBIDDEN",
  INVALID: "INVALID",
  NOT_FOUND: "NOT_FOUND",
  NOT_FUTURE: "NOT_FUTURE",
} as const

export type PanelCancelBookingErrorCode =
  (typeof PANEL_CANCEL_BOOKING_ERROR_CODES)[keyof typeof PANEL_CANCEL_BOOKING_ERROR_CODES]

export const PANEL_CANCEL_BOOKING_MESSAGES = {
  SUCCESS: "Reserva cancelada com sucesso!",
  UNAUTHENTICATED: "Sua sessão expirou. Entre novamente.",
  FORBIDDEN: "Você não tem permissão para cancelar reservas.",
  INVALID: "Reserva inválida.",
  NOT_FOUND: "Esta reserva já foi cancelada.",
  NOT_FUTURE: "Só é possível cancelar reservas que ainda não começaram.",
  UNKNOWN: "Erro ao cancelar reserva. Tente novamente",
} satisfies Record<PanelCancelBookingErrorCode | "SUCCESS" | "UNKNOWN", string>

export const PANEL_NAV_GROUP_LABELS = {
  management: "Gestão",
  account: "Conta",
} as const

export type PanelNavGroup = keyof typeof PANEL_NAV_GROUP_LABELS

export type PanelNavIcon =
  | "dashboard"
  | "calendar"
  | "scissors"
  | "users"
  | "store"
  | "card"
  | "eye"

export interface PanelNavItem {
  id: string
  group: PanelNavGroup
  label: string
  icon: PanelNavIcon
  href?: string
  ownerOnly: boolean
  comingSoon: boolean
}

export const PANEL_NAV_ITEMS: PanelNavItem[] = [
  {
    id: "dashboard",
    group: "management",
    label: "Dashboard",
    icon: "dashboard",
    href: PANEL_HOME_PATH,
    ownerOnly: false,
    comingSoon: false,
  },
  {
    id: "agenda",
    group: "management",
    label: "Agenda",
    icon: "calendar",
    href: "/panel/agenda",
    ownerOnly: false,
    comingSoon: false,
  },
  {
    id: "services",
    group: "management",
    label: "Serviços e preços",
    icon: "scissors",
    href: "/panel/services",
    ownerOnly: false,
    comingSoon: false,
  },
  {
    id: "barbers",
    group: "management",
    label: "Barbeiros",
    icon: "users",
    ownerOnly: true,
    comingSoon: true,
  },
  {
    id: "barbershop",
    group: "management",
    label: "Barbearia",
    icon: "store",
    ownerOnly: true,
    comingSoon: true,
  },
  {
    id: "subscription",
    group: "account",
    label: "Assinatura",
    icon: "card",
    ownerOnly: true,
    comingSoon: true,
  },
  {
    id: "client-app",
    group: "account",
    label: "Ver app do cliente",
    icon: "eye",
    href: "/barbershops",
    ownerOnly: false,
    comingSoon: false,
  },
]
