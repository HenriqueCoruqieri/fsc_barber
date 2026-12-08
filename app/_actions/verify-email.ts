"use server"

import { revalidatePath } from "next/cache"
import { db } from "../_lib/prisma"
import { tokenSchema } from "../_lib/auth-schemas"
import { consumeAuthToken } from "../_lib/auth-tokens"
import { AUTH_MESSAGES, AUTH_TOKEN_TYPES } from "../_constants/auth"

type VerifyEmailResult =
  | { error: string; code?: "INVALID_TOKEN" }
  | { success: true }

export const verifyEmail = async (
  token: unknown,
): Promise<VerifyEmailResult> => {
  const parsed = tokenSchema.safeParse(token)
  if (!parsed.success) {
    return { error: AUTH_MESSAGES.INVALID_TOKEN, code: "INVALID_TOKEN" }
  }

  try {
    const email = await db.$transaction(async (tx) => {
      const consumed = await consumeAuthToken(
        AUTH_TOKEN_TYPES.VERIFY,
        parsed.data,
        tx,
      )
      if (!consumed) return null

      await tx.user.updateMany({
        where: { email: consumed, emailVerified: null },
        data: { emailVerified: new Date() },
      })
      return consumed
    })

    if (!email) {
      return { error: AUTH_MESSAGES.INVALID_TOKEN, code: "INVALID_TOKEN" }
    }

    revalidatePath("/")
    revalidatePath("/(client)/barbershops/[id]", "page")
    return { success: true }
  } catch {
    return { error: AUTH_MESSAGES.ACTION_FAILED }
  }
}
