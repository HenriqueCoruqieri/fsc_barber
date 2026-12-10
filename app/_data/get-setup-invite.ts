import { db } from "../_lib/prisma"
import { AUTH_TOKEN_TYPES } from "../_constants/auth"
import { findValidAuthToken } from "../_lib/auth-tokens"
import { tokenSchema } from "../_lib/auth-schemas"

export interface SetupInvite {
  email: string
  barbershopName: string | null
}

export const getSetupInvite = async (
  token: unknown,
): Promise<SetupInvite | null> => {
  const parsed = tokenSchema.safeParse(token)
  if (!parsed.success) return null

  try {
    const email = await findValidAuthToken(AUTH_TOKEN_TYPES.SETUP, parsed.data)
    if (!email) return null

    const member = await db.barbershopMember.findFirst({
      where: { user: { email: { equals: email, mode: "insensitive" } } },
      select: { barbershop: { select: { name: true } } },
    })

    return { email, barbershopName: member?.barbershop.name ?? null }
  } catch {
    return null
  }
}
