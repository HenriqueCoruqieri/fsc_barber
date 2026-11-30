import { getServerSession } from "next-auth"
import { authOptions } from "../_lib/auth"
import { db } from "../_lib/prisma"

export const getEmailVerificationRequired = async (): Promise<boolean> => {
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id
  if (!userId) return false

  const count = await db.user.count({
    where: { id: userId, password: { not: null }, emailVerified: null },
  })
  return count > 0
}
