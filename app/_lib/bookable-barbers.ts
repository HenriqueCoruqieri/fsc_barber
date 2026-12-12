import type { Prisma } from "@prisma/client"

export const bookableBarberWhere = (
  barbershopId: string,
): Prisma.BarbershopMemberWhereInput => ({
  barbershopId,
  takesBookings: true,
  user: { OR: [{ password: { not: null } }, { accounts: { some: {} } }] },
})
