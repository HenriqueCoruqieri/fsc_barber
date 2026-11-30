"use server"

import { getServerSession } from "next-auth"
import { authOptions } from "../_lib/auth"
import { db } from "../_lib/prisma"
import { sendVerificationEmail } from "../_lib/auth-emails"
import { AUTH_MESSAGES } from "../_constants/auth"

type ResendVerificationResult =
  | { error: string }
  | { success: true; message: string }

const SEND_FAILED = "Não foi possível enviar o e-mail. Tente novamente."

export const resendVerificationEmail =
  async (): Promise<ResendVerificationResult> => {
    try {
      const session = await getServerSession(authOptions)
      const userId = (session?.user as { id?: string } | undefined)?.id
      if (!userId) return { error: "Faça login para continuar." }

      const user = await db.user.findFirst({
        where: { id: userId, password: { not: null }, emailVerified: null },
        select: { email: true },
      })
      if (!user?.email) {
        return { success: true, message: AUTH_MESSAGES.EMAIL_ALREADY_VERIFIED }
      }

      const result = await sendVerificationEmail(user.email)
      if (result === "rate_limited") {
        return { error: AUTH_MESSAGES.EMAIL_RATE_LIMITED }
      }
      if (result === "failed") return { error: SEND_FAILED }
      return { success: true, message: AUTH_MESSAGES.VERIFICATION_SENT }
    } catch {
      return { error: SEND_FAILED }
    }
  }
