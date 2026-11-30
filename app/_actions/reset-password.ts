"use server"

import bcrypt from "bcryptjs"
import { db } from "../_lib/prisma"
import { resetPasswordSchema } from "../_lib/auth-schemas"
import { consumeAuthToken, findValidAuthToken } from "../_lib/auth-tokens"
import { AUTH_MESSAGES, AUTH_TOKEN_TYPES } from "../_constants/auth"

type ResetPasswordResult =
  | { error: string; code?: "INVALID_TOKEN" }
  | { success: true }

const REVOKED_AT = new Date(0)

class InvalidTokenError extends Error {}

export const resetPassword = async (
  input: unknown,
): Promise<ResetPasswordResult> => {
  const parsed = resetPasswordSchema.safeParse(input)
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? AUTH_MESSAGES.INVALID_DATA,
    }
  }

  const { token, password } = parsed.data

  try {
    const validEmail = await findValidAuthToken(AUTH_TOKEN_TYPES.RESET, token)
    if (!validEmail) throw new InvalidTokenError()

    const hash = await bcrypt.hash(password, 10)

    await db.$transaction(async (tx) => {
      const email = await consumeAuthToken(AUTH_TOKEN_TYPES.RESET, token, tx)
      if (!email) throw new InvalidTokenError()

      const user = await tx.user.findFirst({
        where: { email, password: { not: null } },
        select: { id: true, emailVerified: true },
      })
      if (!user) throw new InvalidTokenError()

      const now = new Date()
      await tx.user.update({
        where: { id: user.id },
        data: {
          password: hash,
          passwordChangedAt: now,
          emailVerified: user.emailVerified ?? now,
        },
      })

      await tx.verificationToken.updateMany({
        where: { identifier: `reset:${email}`, expires: { gt: now } },
        data: { expires: REVOKED_AT },
      })
    })

    return { success: true }
  } catch (error) {
    if (error instanceof InvalidTokenError) {
      return { error: AUTH_MESSAGES.INVALID_TOKEN, code: "INVALID_TOKEN" }
    }
    return { error: AUTH_MESSAGES.ACTION_FAILED }
  }
}
