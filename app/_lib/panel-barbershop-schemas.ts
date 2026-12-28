import { z } from "zod"
import {
  BOOKING_LEAD_OPTIONS_MINUTES,
  BOOKING_SLOT_INTERVAL_OPTIONS,
  BOOKING_WINDOW_OPTIONS_DAYS,
  CANCELLATION_DEADLINE_OPTIONS_MINUTES,
} from "../_constants/booking"
import {
  formatPhone,
  isValidPhone,
  normalizePhoneDigits,
} from "../_helpers/format-phone"
import { isAllowedImageUrl } from "./image-url"
import { PANEL_BARBERSHOP_TIME_OPTIONS } from "./panel-barbershop-settings"

export const PANEL_BARBERSHOP_MAX_PHONES = 5

export const PANEL_BARBERSHOP_VALIDATION_MESSAGES = {
  IMAGE_URL_REQUIRED: "Informe o link da imagem.",
  IMAGE_URL_HOST: "Use um link https de um host permitido (utfs.io).",
  IMAGE_URL_MAX: "O link deve ter no máximo 500 caracteres.",
  NAME_REQUIRED: "Informe o nome da barbearia.",
  NAME_MIN: "O nome deve ter pelo menos 2 caracteres.",
  NAME_MAX: "O nome deve ter no máximo 60 caracteres.",
  DESCRIPTION_REQUIRED: "Informe a descrição da barbearia.",
  DESCRIPTION_MAX: "A descrição deve ter no máximo 500 caracteres.",
  ADDRESS_REQUIRED: "Informe o endereço.",
  ADDRESS_MAX: "O endereço deve ter no máximo 120 caracteres.",
  PHONE_FORMAT: "Informe um telefone com DDD (10 ou 11 dígitos).",
  PHONE_DUPLICATE: "Telefone repetido.",
  PHONES_MIN: "Informe pelo menos 1 telefone.",
  PHONES_MAX: "Informe no máximo 5 telefones.",
  TIME_INVALID: "Selecione um horário válido.",
  CLOSING_AFTER_OPENING: "O fechamento deve ser depois da abertura.",
  DAYS_INVALID: "Horários de funcionamento inválidos.",
  SLOT_INTERVAL_INVALID: "Selecione um intervalo válido.",
  LEAD_INVALID: "Selecione uma antecedência válida.",
  WINDOW_INVALID: "Selecione uma janela válida.",
  CANCEL_DEADLINE_INVALID: "Selecione um prazo de cancelamento válido.",
} as const

const slotIntervalValues: string[] = BOOKING_SLOT_INTERVAL_OPTIONS.map(String)
const leadValues: string[] = BOOKING_LEAD_OPTIONS_MINUTES.map(String)
const windowValues: string[] = BOOKING_WINDOW_OPTIONS_DAYS.map(String)
const cancelDeadlineValues: string[] =
  CANCELLATION_DEADLINE_OPTIONS_MINUTES.map(String)

const messages = PANEL_BARBERSHOP_VALIDATION_MESSAGES

const timeSchema = z
  .string()
  .refine(
    (value) => PANEL_BARBERSHOP_TIME_OPTIONS.includes(value),
    messages.TIME_INVALID,
  )

export const panelBarbershopSettingsSchema = z.object({
  imageUrl: z
    .string()
    .trim()
    .min(1, messages.IMAGE_URL_REQUIRED)
    .max(500, messages.IMAGE_URL_MAX)
    .refine((value) => isAllowedImageUrl(value), messages.IMAGE_URL_HOST),
  name: z
    .string()
    .trim()
    .min(1, messages.NAME_REQUIRED)
    .min(2, messages.NAME_MIN)
    .max(60, messages.NAME_MAX),
  description: z
    .string()
    .trim()
    .min(1, messages.DESCRIPTION_REQUIRED)
    .max(500, messages.DESCRIPTION_MAX),
  address: z
    .string()
    .trim()
    .min(1, messages.ADDRESS_REQUIRED)
    .max(120, messages.ADDRESS_MAX),
  phones: z
    .array(
      z.object({
        value: z.string().refine(isValidPhone, messages.PHONE_FORMAT),
      }),
    )
    .min(1, messages.PHONES_MIN)
    .max(PANEL_BARBERSHOP_MAX_PHONES, messages.PHONES_MAX)
    .superRefine((phones, ctx) => {
      const seen = new Set<string>()
      phones.forEach((phone, index) => {
        const digits = normalizePhoneDigits(phone.value)
        if (digits.length !== 10 && digits.length !== 11) return
        if (seen.has(digits)) {
          ctx.addIssue({
            code: "custom",
            message: messages.PHONE_DUPLICATE,
            path: [index, "value"],
          })
        }
        seen.add(digits)
      })
    }),
  slotIntervalMinutes: z
    .string()
    .refine(
      (value) => slotIntervalValues.includes(value),
      messages.SLOT_INTERVAL_INVALID,
    ),
  minBookingLeadMinutes: z
    .string()
    .refine((value) => leadValues.includes(value), messages.LEAD_INVALID),
  bookingWindowDays: z
    .string()
    .refine((value) => windowValues.includes(value), messages.WINDOW_INVALID),
  cancellationDeadlineMinutes: z
    .string()
    .refine(
      (value) => cancelDeadlineValues.includes(value),
      messages.CANCEL_DEADLINE_INVALID,
    ),
  openingDays: z
    .array(
      z.object({
        weekday: z.number().int().min(0).max(6),
        open: z.boolean(),
        opensAt: timeSchema,
        closesAt: timeSchema,
      }),
    )
    .length(7, messages.DAYS_INVALID)
    .superRefine((days, ctx) => {
      const weekdays = new Set(days.map((day) => day.weekday))
      if (weekdays.size !== days.length) {
        ctx.addIssue({ code: "custom", message: messages.DAYS_INVALID })
      }
      days.forEach((day, index) => {
        if (day.open && day.closesAt <= day.opensAt) {
          ctx.addIssue({
            code: "custom",
            message: messages.CLOSING_AFTER_OPENING,
            path: [index, "closesAt"],
          })
        }
      })
    }),
})

export type PanelBarbershopFormInput = z.infer<
  typeof panelBarbershopSettingsSchema
>

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number)
  return hours * 60 + minutes
}

export const toPanelBarbershopSettingsData = (
  parsed: PanelBarbershopFormInput,
) => ({
  imageUrl: parsed.imageUrl,
  name: parsed.name,
  description: parsed.description,
  address: parsed.address,
  phones: parsed.phones.map((phone) =>
    formatPhone(normalizePhoneDigits(phone.value)),
  ),
  slotIntervalMinutes: Number(parsed.slotIntervalMinutes),
  minBookingLeadMinutes: Number(parsed.minBookingLeadMinutes),
  bookingWindowDays: Number(parsed.bookingWindowDays),
  cancellationDeadlineMinutes: Number(parsed.cancellationDeadlineMinutes),
  openingDays: parsed.openingDays.map((day) => ({
    weekday: day.weekday,
    opensAt: day.open ? toMinutes(day.opensAt) : null,
    closesAt: day.open ? toMinutes(day.closesAt) : null,
  })),
})
