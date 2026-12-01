export const BOOKING_OPENING_TIME = "08:00"
export const BOOKING_CLOSING_TIME = "18:00"
export const BOOKING_SLOT_INTERVAL_MINUTES = 30
export const BARBERSHOP_TIMEZONE = "America/Sao_Paulo"

export const BOOKING_ERROR_CODES = {
  UNAUTHENTICATED: "UNAUTHENTICATED",
  EMAIL_NOT_VERIFIED: "EMAIL_NOT_VERIFIED",
  INVALID_INPUT: "INVALID_INPUT",
  PAST_DATE: "PAST_DATE",
  OUTSIDE_SCHEDULE: "OUTSIDE_SCHEDULE",
  SLOT_TAKEN: "SLOT_TAKEN",
  SERVICE_NOT_FOUND: "SERVICE_NOT_FOUND",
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
  SLOT_TAKEN:
    "Este horário acabou de ser reservado por outra pessoa. Escolha outro horário.",
  SERVICE_NOT_FOUND: "Serviço não encontrado.",
  UNKNOWN: "Erro ao criar reserva",
}
