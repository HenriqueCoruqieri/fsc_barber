export const SERVICE_DURATION_OPTIONS_MINUTES = Array.from(
  { length: 16 },
  (_, index) => (index + 1) * 15,
)
export const MAX_BOOKING_OCCUPANCY_MINUTES = Math.max(
  ...SERVICE_DURATION_OPTIONS_MINUTES,
)
export const DEFAULT_BOOKING_SLOT_INTERVAL_MINUTES = 10
export const BOOKING_SLOT_INTERVAL_OPTIONS = [10, 15, 20, 30, 60] as const
export const DEFAULT_BOOKING_LEAD_MINUTES = 60
export const BOOKING_LEAD_OPTIONS_MINUTES = [
  0, 30, 60, 120, 240, 720, 1440,
] as const
export const DEFAULT_BOOKING_WINDOW_DAYS = 30
export const BOOKING_WINDOW_OPTIONS_DAYS = [7, 15, 30, 60, 90] as const
export const DEFAULT_CANCELLATION_DEADLINE_MINUTES = 120
export const CANCELLATION_DEADLINE_OPTIONS_MINUTES = [
  0, 60, 120, 240, 720, 1440,
] as const
export const BARBERSHOP_TIMEZONE = "America/Sao_Paulo"

export const NO_BARBER_LABEL = "Sem barbeiro"
export const DEFAULT_BARBER_NAME = "Barbeiro"

export const BOOKING_ERROR_CODES = {
  UNAUTHENTICATED: "UNAUTHENTICATED",
  EMAIL_NOT_VERIFIED: "EMAIL_NOT_VERIFIED",
  INVALID_INPUT: "INVALID_INPUT",
  PAST_DATE: "PAST_DATE",
  OUTSIDE_SCHEDULE: "OUTSIDE_SCHEDULE",
  CLOSED_DAY: "CLOSED_DAY",
  BARBER_BLOCKED: "BARBER_BLOCKED",
  TOO_SOON: "TOO_SOON",
  OUTSIDE_BOOKING_WINDOW: "OUTSIDE_BOOKING_WINDOW",
  SLOT_TAKEN: "SLOT_TAKEN",
  BARBER_UNAVAILABLE: "BARBER_UNAVAILABLE",
  SERVICE_NOT_FOUND: "SERVICE_NOT_FOUND",
  SERVICE_UNAVAILABLE: "SERVICE_UNAVAILABLE",
  UNKNOWN: "UNKNOWN",
} as const

export type BookingErrorCode =
  (typeof BOOKING_ERROR_CODES)[keyof typeof BOOKING_ERROR_CODES]

export const BOOKING_MESSAGES: Record<BookingErrorCode, string> = {
  UNAUTHENTICATED: "Faça login para reservar.",
  EMAIL_NOT_VERIFIED: "Confirme seu e-mail para fazer reservas.",
  INVALID_INPUT: "Dados da reserva inválidos.",
  PAST_DATE: "Não é possível reservar um horário que já passou.",
  OUTSIDE_SCHEDULE: "Horário fora do funcionamento da barbearia.",
  CLOSED_DAY: "A barbearia está fechada neste dia.",
  BARBER_BLOCKED:
    "Este horário não está mais disponível com esse barbeiro. Escolha outro horário ou barbeiro.",
  TOO_SOON:
    "Este horário está muito próximo. A barbearia exige uma antecedência mínima para reservar. Escolha um horário mais tarde.",
  OUTSIDE_BOOKING_WINDOW: "Esta data ainda não está aberta para reservas.",
  SLOT_TAKEN:
    "Este horário acabou de ser reservado com esse barbeiro. Escolha outro horário ou barbeiro.",
  BARBER_UNAVAILABLE: "Este barbeiro não está mais disponível. Escolha outro.",
  SERVICE_NOT_FOUND: "Serviço não encontrado.",
  SERVICE_UNAVAILABLE: "Este serviço não está mais disponível.",
  UNKNOWN: "Erro ao criar reserva",
}

export const CANCEL_BOOKING_ERROR_CODES = {
  NOT_FOUND: "NOT_FOUND",
  UNAUTHENTICATED: "UNAUTHENTICATED",
  INVALID: "INVALID",
  CANCEL_DEADLINE_PASSED: "CANCEL_DEADLINE_PASSED",
} as const

export type CancelBookingErrorCode =
  (typeof CANCEL_BOOKING_ERROR_CODES)[keyof typeof CANCEL_BOOKING_ERROR_CODES]

export const CANCEL_BOOKING_MESSAGES = {
  SUCCESS: "Reserva cancelada com sucesso!",
  NOT_FOUND: "Esta reserva já foi cancelada.",
  UNAUTHENTICATED: "Sua sessão expirou. Entre novamente para cancelar.",
  INVALID: "Reserva inválida.",
  CANCEL_DEADLINE_PASSED:
    "O prazo para cancelar esta reserva já passou. Fale com a barbearia.",
  UNKNOWN: "Erro ao cancelar reserva. Tente novamente",
} satisfies Record<CancelBookingErrorCode | "SUCCESS" | "UNKNOWN", string>
