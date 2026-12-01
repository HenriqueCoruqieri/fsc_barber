import { cache } from "react"
import { getSession } from "./get-session"
import { db } from "../_lib/prisma"

export type EmailVerificationState = "anonymous" | "required" | "verified"

export const getEmailVerificationState = cache(
  async (): Promise<EmailVerificationState> => {
    const session = await getSession()
    const userId = (session?.user as { id?: string } | undefined)?.id
    if (!userId) return "anonymous"

    const count = await db.user.count({
      where: { id: userId, password: { not: null }, emailVerified: null },
    })
    return count > 0 ? "required" : "verified"
  },
)

export const getEmailVerificationRequired = async (): Promise<boolean> =>
  (await getEmailVerificationState()) === "required"
