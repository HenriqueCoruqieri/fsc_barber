"use server"

import bcrypt from "bcryptjs"
import { db } from "../_lib/prisma"
import { setInitialPasswordSchema } from "../_lib/auth-schemas"
import {
  consumeAuthToken,
  findValidAuthToken,
  revokeAuthTokens,
} from "../_lib/auth-tokens"
import { AUTH_MESSAGES, AUTH_TOKEN_TYPES } from "../_constants/auth"

type SetInitialPasswordResult =
  | { error: string; code?: "INVALID_TOKEN" }
  | { success: true }

class InvalidTokenError extends Error {}

export const setInitialPassword = async (
  input: unknown,
): Promise<SetInitialPasswordResult> => {
  const parsed = setInitialPasswordSchema.safeParse(input)
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? AUTH_MESSAGES.INVALID_DATA,
    }
  }

  const { token, password } = parsed.data

  try {
    const validEmail = await findValidAuthToken(AUTH_TOKEN_TYPES.SETUP, token)
    if (!validEmail) throw new InvalidTokenError()

    const hash = await bcrypt.hash(password, 10)

    await db.$transaction(async (tx) => {
      const email = await consumeAuthToken(AUTH_TOKEN_TYPES.SETUP, token, tx)
      if (!email) throw new InvalidTokenError()

      const rows = await tx.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "User"
        WHERE lower("email") = ${email} AND "password" IS NULL
        FOR UPDATE`
      if (rows.length === 0) throw new InvalidTokenError()

      const user = await tx.user.findUnique({
        where: { id: rows[0].id },
        select: { id: true, emailVerified: true },
      })
      if (!user) throw new InvalidTokenError()

      const accountCount = await tx.account.count({
        where: { userId: user.id },
      })
      if (accountCount > 0) throw new InvalidTokenError()

      const now = new Date()
      await tx.user.update({
        where: { id: user.id },
        data: {
          password: hash,
          passwordChangedAt: now,
          emailVerified: user.emailVerified ?? now,
        },
      })

      await revokeAuthTokens(AUTH_TOKEN_TYPES.SETUP, email, tx)
    })

    return { success: true }
  } catch (error) {
    if (error instanceof InvalidTokenError) {
      return { error: AUTH_MESSAGES.INVALID_TOKEN, code: "INVALID_TOKEN" }
    }
    return { error: AUTH_MESSAGES.ACTION_FAILED }
  }
}
