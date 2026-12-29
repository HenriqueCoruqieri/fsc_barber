export const MAX_BLOCK_REASON_LENGTH = 40
export const DEFAULT_BLOCK_LABEL = "Horário bloqueado"
export const CLOSED_DAY_BLOCK_MESSAGE = "A barbearia está fechada neste dia."

export const PANEL_TIME_BLOCK_ERROR_CODES = {
  UNAUTHENTICATED: "UNAUTHENTICATED",
  FORBIDDEN: "FORBIDDEN",
  INVALID: "INVALID",
  OUT_OF_RANGE: "OUT_OF_RANGE",
  PAST_TIME: "PAST_TIME",
  OUTSIDE_HOURS: "OUTSIDE_HOURS",
  OVERLAPS: "OVERLAPS",
  BARBER_UNAVAILABLE: "BARBER_UNAVAILABLE",
  HAS_BOOKINGS: "HAS_BOOKINGS",
  NOT_FOUND: "NOT_FOUND",
} as const

export type PanelTimeBlockErrorCode =
  (typeof PANEL_TIME_BLOCK_ERROR_CODES)[keyof typeof PANEL_TIME_BLOCK_ERROR_CODES]

export const PANEL_TIME_BLOCK_MESSAGES = {
  CREATED: "Horário bloqueado.",
  REMOVED: "Bloqueio removido.",
  UNAUTHENTICATED: "Sua sessão expirou. Entre novamente.",
  FORBIDDEN: "Você não tem permissão para bloquear horários.",
  INVALID: "Dados do bloqueio inválidos.",
  OUT_OF_RANGE: "Escolha uma data de hoje até 365 dias à frente.",
  PAST_TIME: "O início precisa ser depois do horário atual.",
  OUTSIDE_HOURS:
    "O bloqueio precisa ficar dentro do horário de funcionamento do dia.",
  OVERLAPS: "Este barbeiro já tem um bloqueio neste horário.",
  BARBER_UNAVAILABLE: "Este barbeiro não está disponível para bloqueio.",
  HAS_BOOKINGS: "Há reservas neste horário. Cancele-as na Agenda antes.",
  NOT_FOUND: "Este bloqueio já foi removido.",
  UNKNOWN: "Erro ao salvar bloqueio. Tente novamente",
} as const
