"use server"

import { after } from "next/server"
import { db } from "../_lib/prisma"
import { forgotPasswordSchema } from "../_lib/auth-schemas"
import { sendPasswordResetEmail } from "../_lib/auth-emails"
import { AUTH_MESSAGES } from "../_constants/auth"

type RequestPasswordResetResult =
  | { error: string }
  | { success: true; message: string }

export const requestPasswordReset = async (
  input: unknown,
): Promise<RequestPasswordResetResult> => {
  const parsed = forgotPasswordSchema.safeParse(input)
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? AUTH_MESSAGES.INVALID_DATA,
    }
  }

  const { email } = parsed.data

  try {
    after(async () => {
      try {
        const count = await db.user.count({
          where: { email, password: { not: null } },
        })
        if (count === 0) return
        await sendPasswordResetEmail(email)
      } catch {
        console.error("[auth-email] Falha ao processar pedido de redefinição.")
      }
    })
  } catch {
    console.error("[auth-email] Falha ao agendar pedido de redefinição.")
  }

  return { success: true, message: AUTH_MESSAGES.RESET_REQUESTED }
}
