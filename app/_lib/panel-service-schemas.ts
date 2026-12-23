import { z } from "zod"
import { SERVICE_DURATION_OPTIONS_MINUTES } from "../_constants/booking"
import { isAllowedImageUrl } from "./image-url"
import formatDuration from "../_helpers/format-duration"

export const PANEL_SERVICE_PRICE_PATTERN = /^\d{1,4}([.,]\d{1,2})?$/

export const PANEL_SERVICE_DEFAULT_DURATION = "30"

export const PANEL_SERVICE_DURATION_OPTIONS =
  SERVICE_DURATION_OPTIONS_MINUTES.map((minutes) => ({
    value: String(minutes),
    label: formatDuration(minutes),
  }))

export const PANEL_SERVICE_VALIDATION_MESSAGES = {
  NAME_REQUIRED: "Informe o nome do serviço.",
  NAME_MIN: "O nome deve ter pelo menos 2 caracteres.",
  NAME_MAX: "O nome deve ter no máximo 60 caracteres.",
  DESCRIPTION_REQUIRED: "Informe a descrição do serviço.",
  DESCRIPTION_MAX: "A descrição deve ter no máximo 200 caracteres.",
  PRICE_REQUIRED: "Informe o preço.",
  PRICE_FORMAT: "Use um valor como 60 ou 60,50 (até 9.999,99).",
  PRICE_POSITIVE: "O preço deve ser maior que zero.",
  DURATION_REQUIRED: "Selecione a duração.",
  IMAGE_URL_HOST: "Use um link https de um host permitido (utfs.io).",
  BARBERS_REQUIRED: "Selecione pelo menos um barbeiro.",
  IMAGE_URL_MAX: "O link deve ter no máximo 500 caracteres.",
} as const

export const parsePanelServicePriceToCents = (value: string) => {
  const normalized = value.trim()
  if (!PANEL_SERVICE_PRICE_PATTERN.test(normalized)) return null
  const [integer, decimals = ""] = normalized.replace(",", ".").split(".")
  return Number(integer) * 100 + Number(decimals.padEnd(2, "0"))
}

const durationValues = PANEL_SERVICE_DURATION_OPTIONS.map(
  (option) => option.value,
)

export const panelServiceSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, PANEL_SERVICE_VALIDATION_MESSAGES.NAME_REQUIRED)
      .min(2, PANEL_SERVICE_VALIDATION_MESSAGES.NAME_MIN)
      .max(60, PANEL_SERVICE_VALIDATION_MESSAGES.NAME_MAX),
    description: z
      .string()
      .trim()
      .min(1, PANEL_SERVICE_VALIDATION_MESSAGES.DESCRIPTION_REQUIRED)
      .max(200, PANEL_SERVICE_VALIDATION_MESSAGES.DESCRIPTION_MAX),
    price: z
      .string()
      .trim()
      .superRefine((value, ctx) => {
        if (!value) {
          ctx.addIssue({
            code: "custom",
            message: PANEL_SERVICE_VALIDATION_MESSAGES.PRICE_REQUIRED,
          })
          return
        }
        const cents = parsePanelServicePriceToCents(value)
        if (cents === null) {
          ctx.addIssue({
            code: "custom",
            message: PANEL_SERVICE_VALIDATION_MESSAGES.PRICE_FORMAT,
          })
          return
        }
        if (cents <= 0) {
          ctx.addIssue({
            code: "custom",
            message: PANEL_SERVICE_VALIDATION_MESSAGES.PRICE_POSITIVE,
          })
        }
      }),
    durationMinutes: z
      .string()
      .refine(
        (value) => durationValues.includes(value),
        PANEL_SERVICE_VALIDATION_MESSAGES.DURATION_REQUIRED,
      ),
    imageUrl: z
      .string()
      .trim()
      .max(500, PANEL_SERVICE_VALIDATION_MESSAGES.IMAGE_URL_MAX)
      .refine(
        (value) => value === "" || isAllowedImageUrl(value),
        PANEL_SERVICE_VALIDATION_MESSAGES.IMAGE_URL_HOST,
      ),
    active: z.boolean(),
    memberIds: z
      .array(z.uuid())
      .refine((ids) => new Set(ids).size === ids.length),
  })
  .refine((value) => !(value.active && value.memberIds.length === 0), {
    message: PANEL_SERVICE_VALIDATION_MESSAGES.BARBERS_REQUIRED,
    path: ["memberIds"],
    when: (payload) =>
      !payload.issues.some((issue) => {
        const key = issue.path?.[0]
        return key === undefined || key === "active" || key === "memberIds"
      }),
  })

export type PanelServiceFormInput = z.infer<typeof panelServiceSchema>

export const toPanelServiceData = (parsed: PanelServiceFormInput) => {
  const priceInCents = parsePanelServicePriceToCents(parsed.price)
  if (priceInCents === null) throw new Error("Invalid service price")
  return {
    name: parsed.name,
    description: parsed.description,
    priceInCents,
    durationMinutes: Number(parsed.durationMinutes),
    imageUrl: parsed.imageUrl === "" ? null : parsed.imageUrl,
    active: parsed.active,
    memberIds: parsed.memberIds,
  }
}
