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

export const PANEL_SERVICE_ERROR_CODES = {
  UNAUTHENTICATED: "UNAUTHENTICATED",
  FORBIDDEN: "FORBIDDEN",
  INVALID: "INVALID",
  NOT_FOUND: "NOT_FOUND",
  DUPLICATE_NAME: "DUPLICATE_NAME",
  HAS_FUTURE_BOOKINGS: "HAS_FUTURE_BOOKINGS",
  BARBER_HAS_FUTURE_BOOKINGS: "BARBER_HAS_FUTURE_BOOKINGS",
} as const

export type PanelServiceErrorCode =
  (typeof PANEL_SERVICE_ERROR_CODES)[keyof typeof PANEL_SERVICE_ERROR_CODES]

export type PanelServiceActionResult =
  | { ok: true }
  | {
      ok: false
      code: PanelServiceErrorCode
      futureBookingsCount?: number
      barberName?: string
    }

export const formatPanelServiceBarberBlockMessage = (
  barberName: string,
  count: number,
) =>
  count === 1
    ? `${barberName} tem 1 reserva futura deste serviço. Cancele-a na Agenda antes de removê-lo.`
    : `${barberName} tem ${count} reservas futuras deste serviço. Cancele-as na Agenda antes de removê-lo.`

export const formatPanelServiceFutureBookingsMessage = (count: number) =>
  count === 1
    ? "Este serviço tem 1 reserva futura. Cancele-a na Agenda antes de desativar."
    : `Este serviço tem ${count} reservas futuras. Cancele-as na Agenda antes de desativar.`

export const PANEL_SERVICE_MESSAGES = {
  CREATED: "Serviço criado!",
  UPDATED: "Serviço atualizado!",
  UNAUTHENTICATED: "Sua sessão expirou. Entre novamente.",
  FORBIDDEN: "Você não tem permissão para gerenciar serviços.",
  INVALID: "Dados do serviço inválidos.",
  NOT_FOUND: "Serviço não encontrado.",
  DUPLICATE_NAME: "Já existe um serviço com esse nome.",
  BARBER_HAS_FUTURE_BOOKINGS:
    "Há reservas futuras de um barbeiro removido. Cancele-as na Agenda antes de removê-lo.",
  UNKNOWN: "Erro ao salvar serviço. Tente novamente",
} as const

export const PANEL_BARBERSHOP_ERROR_CODES = {
  UNAUTHENTICATED: "UNAUTHENTICATED",
  FORBIDDEN: "FORBIDDEN",
  INVALID: "INVALID",
} as const

export type PanelBarbershopErrorCode =
  (typeof PANEL_BARBERSHOP_ERROR_CODES)[keyof typeof PANEL_BARBERSHOP_ERROR_CODES]

export type PanelBarbershopActionResult =
  | { ok: true }
  | { ok: false; code: PanelBarbershopErrorCode }

export const PANEL_BARBERSHOP_MESSAGES = {
  UPDATED: "Barbearia atualizada!",
  UNAUTHENTICATED: "Sua sessão expirou. Entre novamente.",
  FORBIDDEN: "Você não tem permissão para editar a barbearia.",
  INVALID: "Dados da barbearia inválidos.",
  UNKNOWN: "Erro ao salvar barbearia. Tente novamente",
} as const

export const PANEL_TEAM_ERROR_CODES = {
  UNAUTHENTICATED: "UNAUTHENTICATED",
  FORBIDDEN: "FORBIDDEN",
  INVALID: "INVALID",
  ALREADY_MEMBER: "ALREADY_MEMBER",
  OTHER_BARBERSHOP: "OTHER_BARBERSHOP",
  TOO_MANY_PENDING: "TOO_MANY_PENDING",
  NOT_FOUND: "NOT_FOUND",
  NOT_PENDING: "NOT_PENDING",
  RATE_LIMITED: "RATE_LIMITED",
  EMAIL_FAILED: "EMAIL_FAILED",
  HAS_FUTURE_BOOKINGS: "HAS_FUTURE_BOOKINGS",
} as const

export type PanelTeamErrorCode =
  (typeof PANEL_TEAM_ERROR_CODES)[keyof typeof PANEL_TEAM_ERROR_CODES]

export type PanelTeamInviteResult =
  | { ok: true; kind: "invited" | "linked"; emailSent: boolean; name: string }
  | { ok: false; code: PanelTeamErrorCode }

export type PanelTeamActionResult =
  | { ok: true; wasPending?: boolean }
  | { ok: false; code: PanelTeamErrorCode; futureBookingsCount?: number }

export const formatPanelTeamFutureBookings = (
  count: number,
  action: "disable" | "remove",
) => {
  const tail = action === "disable" ? "deixar de atender" : "remover"
  return count === 1
    ? `Este barbeiro tem 1 reserva futura. Cancele-a na Agenda antes de ${tail}.`
    : `Este barbeiro tem ${count} reservas futuras. Cancele-as na Agenda antes de ${tail}.`
}

export const PANEL_TEAM_MESSAGES = {
  HAS_FUTURE_BOOKINGS:
    "Este barbeiro tem reservas futuras. Cancele-as na Agenda antes de continuar.",
  TAKES_BOOKINGS_ON: "Barbeiro passou a atender clientes.",
  TAKES_BOOKINGS_OFF: "Barbeiro deixou de atender clientes.",
  NOT_FOUND: "Barbeiro não encontrado.",
  NOT_PENDING: "Este convite já foi aceito.",
  RATE_LIMITED: "Aguarde alguns instantes antes de reenviar o convite.",
  EMAIL_FAILED: "Não foi possível enviar o e-mail. Tente novamente.",
  PHONE_UPDATED: "Telefone atualizado!",
  REMOVED: "Barbeiro removido da equipe.",
  INVITE_CANCELED: "Convite cancelado.",
  INVITE_RESENT: "Convite reenviado.",
  UNAUTHENTICATED: "Sua sessão expirou. Entre novamente.",
  FORBIDDEN: "Você não tem permissão para gerenciar a equipe.",
  INVALID: "Dados do barbeiro inválidos.",
  ALREADY_MEMBER: "Este e-mail já faz parte da equipe.",
  OTHER_BARBERSHOP: "Este e-mail já está vinculado a outra barbearia.",
  TOO_MANY_PENDING:
    "Limite de 10 convites pendentes atingido. Cancele um convite para enviar outro.",
  INVITE_NO_EMAIL:
    "Convite criado, mas o e-mail não foi enviado. Use Reenviar.",
  UNKNOWN: "Erro ao salvar. Tente novamente",
} as const

export const formatPanelTeamInviteSent = (email: string) =>
  `Convite enviado para ${email}.`

export const formatPanelTeamLinked = (name: string) =>
  `${name} já tinha conta e foi adicionado à equipe.`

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
    href: "/panel/team",
    ownerOnly: true,
    comingSoon: false,
  },
  {
    id: "barbershop",
    group: "management",
    label: "Barbearia",
    icon: "store",
    href: "/panel/barbershop",
    ownerOnly: true,
    comingSoon: false,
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
