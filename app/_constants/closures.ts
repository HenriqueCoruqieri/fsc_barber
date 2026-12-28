export const MAX_CLOSURE_DAYS = 90
export const MAX_CLOSURE_DAYS_AHEAD = 365
export const MAX_CLOSURE_TITLE_LENGTH = 60
export const MAX_CLOSURE_CONFLICTS_LISTED = 20

export const PANEL_CLOSURE_ERROR_CODES = {
  UNAUTHENTICATED: "UNAUTHENTICATED",
  FORBIDDEN: "FORBIDDEN",
  INVALID: "INVALID",
  OUT_OF_RANGE: "OUT_OF_RANGE",
  OVERLAPS: "OVERLAPS",
  DAY_ALREADY_CLOSED: "DAY_ALREADY_CLOSED",
  NOT_REDUCING: "NOT_REDUCING",
  HAS_BOOKINGS: "HAS_BOOKINGS",
  NOT_FOUND: "NOT_FOUND",
} as const

export type PanelClosureErrorCode =
  (typeof PANEL_CLOSURE_ERROR_CODES)[keyof typeof PANEL_CLOSURE_ERROR_CODES]

export const PANEL_CLOSURE_MESSAGES = {
  CREATED: "Fechamento adicionado.",
  REMOVED: "Fechamento removido.",
  UNAUTHENTICATED: "Sua sessão expirou. Entre novamente.",
  FORBIDDEN: "Você não tem permissão para gerenciar fechamentos.",
  INVALID: "Dados do fechamento inválidos.",
  OUT_OF_RANGE: "Escolha datas de hoje até 365 dias à frente.",
  OVERLAPS: "Já existe um fechamento neste período.",
  DAY_ALREADY_CLOSED: "A barbearia já fecha neste dia da semana.",
  NOT_REDUCING:
    "O horário especial precisa ser menor que o horário normal deste dia.",
  HAS_BOOKINGS: "Há reservas neste período. Cancele-as na Agenda antes.",
  NOT_FOUND: "Este fechamento já foi removido.",
  UNKNOWN: "Erro ao salvar fechamento. Tente novamente",
} as const
