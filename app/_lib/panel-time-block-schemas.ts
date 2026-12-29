import { z } from "zod"
import { MAX_BLOCK_REASON_LENGTH } from "../_constants/time-blocks"
import { isValidBarbershopDay, toMinutes } from "./booking-schedule"
import { PANEL_BARBERSHOP_TIME_OPTIONS } from "./panel-barbershop-settings"

export const PANEL_TIME_BLOCK_VALIDATION_MESSAGES = {
  BARBER_REQUIRED: "Selecione o barbeiro.",
  DAY_INVALID: "Selecione uma data válida.",
  TIME_INVALID: "Selecione um horário válido.",
  END_AFTER_START: "O fim deve ser depois do início.",
  REASON_MAX: `O motivo deve ter no máximo ${MAX_BLOCK_REASON_LENGTH} caracteres.`,
} as const

const messages = PANEL_TIME_BLOCK_VALIDATION_MESSAGES

const timeSchema = z
  .string()
  .refine(
    (value) => PANEL_BARBERSHOP_TIME_OPTIONS.includes(value),
    messages.TIME_INVALID,
  )

export const panelTimeBlockSchema = z
  .object({
    barberId: z.string().min(1, messages.BARBER_REQUIRED).max(100),
    day: z.string().refine(isValidBarbershopDay, messages.DAY_INVALID),
    startTime: timeSchema,
    endTime: timeSchema,
    reason: z
      .string()
      .trim()
      .max(MAX_BLOCK_REASON_LENGTH, messages.REASON_MAX)
      .optional()
      .default(""),
  })
  .superRefine((value, ctx) => {
    if (value.endTime <= value.startTime) {
      ctx.addIssue({
        code: "custom",
        message: messages.END_AFTER_START,
        path: ["endTime"],
      })
    }
  })

export type PanelTimeBlockFormInput = z.infer<typeof panelTimeBlockSchema>

export const toPanelTimeBlockData = (parsed: PanelTimeBlockFormInput) => ({
  barberId: parsed.barberId,
  day: parsed.day,
  startMinute: toMinutes(parsed.startTime),
  endMinute: toMinutes(parsed.endTime),
  reason: parsed.reason === "" ? null : parsed.reason,
})

export const panelTimeBlockIdSchema = z.uuid()
