import { z } from "zod"
import { PANEL_BARBERSHOP_VALIDATION_MESSAGES } from "./panel-barbershop-schemas"
import { isValidPanelPhone } from "./panel-barbershop-settings"

export const PANEL_TEAM_VALIDATION_MESSAGES = {
  NAME: "Informe o nome (2 a 50 caracteres).",
  EMAIL: "Informe um e-mail válido.",
  PHONE: PANEL_BARBERSHOP_VALIDATION_MESSAGES.PHONE_FORMAT,
} as const

const phoneSchema = z
  .string()
  .refine(isValidPanelPhone, PANEL_TEAM_VALIDATION_MESSAGES.PHONE)

export const panelTeamPhoneSchema = z.object({
  phone: phoneSchema,
})

export const panelTeamInviteSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, PANEL_TEAM_VALIDATION_MESSAGES.NAME)
    .max(50, PANEL_TEAM_VALIDATION_MESSAGES.NAME),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email(PANEL_TEAM_VALIDATION_MESSAGES.EMAIL)),
  phone: phoneSchema,
})

export type PanelTeamPhoneFormInput = z.input<typeof panelTeamPhoneSchema>
export type PanelTeamInviteFormInput = z.input<typeof panelTeamInviteSchema>
