import { z } from "zod"
import {
  MAX_CLOSURE_DAYS,
  MAX_CLOSURE_TITLE_LENGTH,
} from "../_constants/closures"
import {
  barbershopDayToDbDate,
  isValidBarbershopDay,
  toMinutes,
} from "./booking-schedule"
import { PANEL_BARBERSHOP_TIME_OPTIONS } from "./panel-barbershop-settings"

export const PANEL_CLOSURE_VALIDATION_MESSAGES = {
  TITLE_REQUIRED: "Informe um título.",
  TITLE_MAX: `O título deve ter no máximo ${MAX_CLOSURE_TITLE_LENGTH} caracteres.`,
  DAY_INVALID: "Selecione uma data válida.",
  END_BEFORE_START: "O fim deve ser no mesmo dia ou depois do início.",
  PERIOD_MAX: `O período deve ter no máximo ${MAX_CLOSURE_DAYS} dias.`,
  TIME_INVALID: "Selecione um horário válido.",
  CLOSING_AFTER_OPENING: "O fechamento deve ser depois da abertura.",
  SINGLE_DAY: "O horário especial vale para um único dia.",
} as const

const messages = PANEL_CLOSURE_VALIDATION_MESSAGES

const DAY_MS = 24 * 60 * 60 * 1000

const titleSchema = z
  .string()
  .trim()
  .min(1, messages.TITLE_REQUIRED)
  .max(MAX_CLOSURE_TITLE_LENGTH, messages.TITLE_MAX)

const daySchema = z.string().refine(isValidBarbershopDay, messages.DAY_INVALID)

const timeSchema = z
  .string()
  .refine(
    (value) => PANEL_BARBERSHOP_TIME_OPTIONS.includes(value),
    messages.TIME_INVALID,
  )

const fullClosureSchema = z
  .object({
    kind: z.literal("FULL"),
    title: titleSchema,
    startDay: daySchema,
    endDay: daySchema,
  })
  .superRefine((value, ctx) => {
    if (
      !isValidBarbershopDay(value.startDay) ||
      !isValidBarbershopDay(value.endDay)
    ) {
      return
    }
    if (value.endDay < value.startDay) {
      ctx.addIssue({
        code: "custom",
        message: messages.END_BEFORE_START,
        path: ["endDay"],
      })
      return
    }
    const days =
      (barbershopDayToDbDate(value.endDay).getTime() -
        barbershopDayToDbDate(value.startDay).getTime()) /
        DAY_MS +
      1
    if (days > MAX_CLOSURE_DAYS) {
      ctx.addIssue({
        code: "custom",
        message: messages.PERIOD_MAX,
        path: ["endDay"],
      })
    }
  })

const partialClosureSchema = z
  .object({
    kind: z.literal("PARTIAL"),
    title: titleSchema,
    startDay: daySchema,
    endDay: daySchema,
    opensAt: timeSchema,
    closesAt: timeSchema,
  })
  .superRefine((value, ctx) => {
    if (value.endDay !== value.startDay) {
      ctx.addIssue({
        code: "custom",
        message: messages.SINGLE_DAY,
        path: ["endDay"],
      })
    }
    if (value.closesAt <= value.opensAt) {
      ctx.addIssue({
        code: "custom",
        message: messages.CLOSING_AFTER_OPENING,
        path: ["closesAt"],
      })
    }
  })

export const panelClosureSchema = z.discriminatedUnion("kind", [
  fullClosureSchema,
  partialClosureSchema,
])

export type PanelClosureFormInput = z.infer<typeof panelClosureSchema>

export const toPanelClosureData = (parsed: PanelClosureFormInput) => ({
  title: parsed.title,
  startDay: parsed.startDay,
  endDay: parsed.endDay,
  opensAt: parsed.kind === "PARTIAL" ? toMinutes(parsed.opensAt) : null,
  closesAt: parsed.kind === "PARTIAL" ? toMinutes(parsed.closesAt) : null,
})

export const panelClosureIdSchema = z.uuid()
