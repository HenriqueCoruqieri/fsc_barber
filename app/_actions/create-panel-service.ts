"use server"

import { Prisma } from "@prisma/client"
import { db } from "../_lib/prisma"
import { getPanelActionAccess } from "../_data/get-panel-access"
import {
  PANEL_SERVICE_ERROR_CODES,
  type PanelServiceActionResult,
} from "../_constants/panel"
import {
  panelServiceSchema,
  toPanelServiceData,
} from "../_lib/panel-service-schemas"
import { lockBarbershopMembersShared } from "../_lib/lock-barbershop-members"
import { revalidatePanelServices } from "../_lib/revalidate-panel-services"

export const createPanelService = async (
  input: unknown,
): Promise<PanelServiceActionResult> => {
  const result = await getPanelActionAccess({ ownerOnly: true })
  if (!result.ok) {
    return { ok: false, code: PANEL_SERVICE_ERROR_CODES[result.code] }
  }
  const { barbershopId } = result.access

  const parsed = panelServiceSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, code: PANEL_SERVICE_ERROR_CODES.INVALID }
  }
  const data = toPanelServiceData(parsed.data)

  const duplicate = await db.barbershopService.findFirst({
    where: { barbershopId, name: { equals: data.name, mode: "insensitive" } },
    select: { id: true },
  })
  if (duplicate) {
    return { ok: false, code: PANEL_SERVICE_ERROR_CODES.DUPLICATE_NAME }
  }

  if (data.memberIds && data.active && data.memberIds.length === 0) {
    return { ok: false, code: PANEL_SERVICE_ERROR_CODES.INVALID }
  }

  try {
    const invalid = await db.$transaction(async (tx): Promise<boolean> => {
      const service = await tx.barbershopService.create({
        data: {
          barbershopId,
          name: data.name,
          description: data.description,
          imageUrl: data.imageUrl,
          price: new Prisma.Decimal(data.priceInCents).div(100),
          durationMinutes: data.durationMinutes,
          active: data.active,
        },
        select: { id: true },
      })
      const requestedIds =
        data.memberIds ??
        (
          await tx.barbershopMember.findMany({
            where: { barbershopId },
            select: { id: true },
          })
        ).map((member) => member.id)
      await lockBarbershopMembersShared(tx, barbershopId, requestedIds)
      const members = await tx.barbershopMember.findMany({
        where: { barbershopId, id: { in: requestedIds } },
        select: { id: true },
      })
      if (members.length !== requestedIds.length) return true
      await tx.barberService.createMany({
        data: members.map((member) => ({
          memberId: member.id,
          serviceId: service.id,
          barbershopId,
        })),
      })
      return false
    })
    if (invalid) {
      return { ok: false, code: PANEL_SERVICE_ERROR_CODES.INVALID }
    }
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      return { ok: false, code: PANEL_SERVICE_ERROR_CODES.INVALID }
    }
    throw error
  }

  revalidatePanelServices()
  return { ok: true }
}
