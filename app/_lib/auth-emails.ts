import { AUTH_TOKEN_TYPES } from "../_constants/auth"
import { buildAuthLink, createAuthToken, getAuthBaseUrl } from "./auth-tokens"
import {
  passwordResetEmail,
  teamAddedEmail,
  teamSetupEmail,
  verificationEmail,
} from "./email-templates"
import { sendEmail } from "./email"
import type { AuthTokenType } from "./auth-tokens"

export type AuthEmailResult = "sent" | "rate_limited" | "failed"

const LINK_PATHS: Record<AuthTokenType, string> = {
  verify: "/verify-email",
  reset: "/reset-password",
  setup: "/set-password",
}

const dispatchAuthEmail = async (
  kind: AuthTokenType,
  email: string,
  barbershopName = "",
): Promise<AuthEmailResult> => {
  try {
    const path = LINK_PATHS[kind]
    getAuthBaseUrl()

    const created = await createAuthToken(kind, email)
    if ("rateLimited" in created) return "rate_limited"

    const url = buildAuthLink(path, created.token)
    const content =
      kind === "verify"
        ? verificationEmail(url)
        : kind === "reset"
          ? passwordResetEmail(url)
          : teamSetupEmail(url, barbershopName)
    const { ok } = await sendEmail({ to: email, ...content, type: kind, url })
    return ok ? "sent" : "failed"
  } catch (error) {
    const message = error instanceof Error ? error.message : "erro desconhecido"
    console.error(`[auth-email] Falha ao enviar (${kind}): ${message}`)
    return "failed"
  }
}

export const sendVerificationEmail = (email: string) =>
  dispatchAuthEmail(AUTH_TOKEN_TYPES.VERIFY, email)

export const sendPasswordResetEmail = (email: string) =>
  dispatchAuthEmail(AUTH_TOKEN_TYPES.RESET, email)

export const sendTeamSetupEmail = (email: string, barbershopName: string) =>
  dispatchAuthEmail(AUTH_TOKEN_TYPES.SETUP, email, barbershopName)

export const sendTeamAddedEmail = async (
  email: string,
  barbershopName: string,
): Promise<AuthEmailResult> => {
  try {
    const url = `${getAuthBaseUrl()}/panel`
    const content = teamAddedEmail(url, barbershopName)
    const { ok } = await sendEmail({
      to: email,
      ...content,
      type: "team-added",
      url,
    })
    return ok ? "sent" : "failed"
  } catch (error) {
    const message = error instanceof Error ? error.message : "erro desconhecido"
    console.error(`[auth-email] Falha ao enviar (team-added): ${message}`)
    return "failed"
  }
}
