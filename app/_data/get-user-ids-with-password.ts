import { db } from "../_lib/prisma"

export const getUserIdsWithPassword = async (
  userIds: string[],
): Promise<Set<string>> => {
  if (userIds.length === 0) return new Set()
  const users = await db.user.findMany({
    where: { id: { in: userIds }, password: { not: null } },
    select: { id: true },
  })
  return new Set(users.map((user) => user.id))
}
