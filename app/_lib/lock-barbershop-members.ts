import { Prisma } from "@prisma/client"

export const lockBarbershopMembersShared = async (
  tx: Prisma.TransactionClient,
  barbershopId: string,
  memberIds: string[],
) => {
  if (memberIds.length === 0) return
  await tx.$queryRaw`SELECT 1 FROM "BarbershopMember" WHERE "id" IN (${Prisma.join(memberIds)}) AND "barbershopId" = ${barbershopId} ORDER BY "id" FOR SHARE`
}
