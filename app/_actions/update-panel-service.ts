"use server"

import { Prisma } from "@prisma/client"
import { z } from "zod"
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

const serviceIdSchema = z.uuid()

export const updatePanelService = async (
  serviceId: string,
  input: unknown,
): Promise<PanelServiceActionResult> => {
  const result = await getPanelActionAccess({ ownerOnly: true })
  if (!result.ok) {
    return { ok: false, code: PANEL_SERVICE_ERROR_CODES[result.code] }
  }
  const { barbershopId } = result.access

  const parsedId = serviceIdSchema.safeParse(serviceId)
  const parsed = panelServiceSchema.safeParse(input)
  if (!parsedId.success || !parsed.success) {
    return { ok: false, code: PANEL_SERVICE_ERROR_CODES.INVALID }
  }
  const id = parsedId.data
  const data = toPanelServiceData(parsed.data)

  if (data.memberIds && data.active && data.memberIds.length === 0) {
    return { ok: false, code: PANEL_SERVICE_ERROR_CODES.INVALID }
  }

  const outcome = await db.$transaction(
    async (tx): Promise<PanelServiceActionResult> => {
      const rows = await tx.$queryRaw<{ active: boolean }[]>`
        SELECT "active" FROM "BarbershopService"
        WHERE "id" = ${id} AND "barbershopId" = ${barbershopId}
        FOR UPDATE`
      if (rows.length === 0) {
        return { ok: false, code: PANEL_SERVICE_ERROR_CODES.NOT_FOUND }
      }

      if (rows[0].active && !data.active) {
        const futureBookingsCount = await tx.booking.count({
          where: { serviceId: id, barbershopId, date: { gt: new Date() } },
        })
        if (futureBookingsCount > 0) {
          return {
            ok: false,
            code: PANEL_SERVICE_ERROR_CODES.HAS_FUTURE_BOOKINGS,
            futureBookingsCount,
          }
        }
      }

      const duplicate = await tx.barbershopService.findFirst({
        where: {
          barbershopId,
          id: { not: id },
          name: { equals: data.name, mode: "insensitive" },
        },
        select: { id: true },
      })
      if (duplicate) {
        return { ok: false, code: PANEL_SERVICE_ERROR_CODES.DUPLICATE_NAME }
      }

      let removedIds: string[] = []
      let addedIds: string[] = []
      if (data.memberIds) {
        const currentIds = (
          await tx.barberService.findMany({
            where: { serviceId: id },
            select: { memberId: true },
          })
        ).map((row) => row.memberId)
        const nextIds = data.memberIds
        const lockIds = [...new Set([...currentIds, ...nextIds])].sort()
        await lockBarbershopMembersShared(tx, barbershopId, lockIds)
        const nextMembers = await tx.barbershopMember.count({
          where: { barbershopId, id: { in: nextIds } },
        })
        if (nextMembers !== nextIds.length) {
          return { ok: false, code: PANEL_SERVICE_ERROR_CODES.INVALID }
        }
        removedIds = currentIds.filter(
          (memberId) => !nextIds.includes(memberId),
        )
        addedIds = nextIds.filter((memberId) => !currentIds.includes(memberId))

        if (removedIds.length > 0) {
          const removedMembers = await tx.barbershopMember.findMany({
            where: { id: { in: removedIds }, barbershopId },
            select: { user: { select: { id: true, name: true } } },
          })
          const groups = await tx.booking.groupBy({
            by: ["barberId"],
            where: {
              serviceId: id,
              barbershopId,
              date: { gt: new Date() },
              barberId: { in: removedMembers.map((member) => member.user.id) },
            },
            _count: { _all: true },
          })
          const countByBarber = new Map(
            groups.map((group) => [group.barberId, group._count._all]),
          )
          const blocked = removedMembers
            .map((member) => ({
              name: member.user.name?.trim() || "Barbeiro",
              count: countByBarber.get(member.user.id) ?? 0,
            }))
            .filter((member) => member.count > 0)
            .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))[0]
          if (blocked) {
            return {
              ok: false,
              code: PANEL_SERVICE_ERROR_CODES.BARBER_HAS_FUTURE_BOOKINGS,
              futureBookingsCount: blocked.count,
              barberName: blocked.name,
            }
          }
        }
      }

      await tx.barbershopService.update({
        where: { id },
        data: {
          name: data.name,
          description: data.description,
          imageUrl: data.imageUrl,
          price: new Prisma.Decimal(data.priceInCents).div(100),
          durationMinutes: data.durationMinutes,
          active: data.active,
        },
        select: { id: true },
      })
      if (removedIds.length > 0) {
        await tx.barberService.deleteMany({
          where: { serviceId: id, memberId: { in: removedIds } },
        })
      }
      if (addedIds.length > 0) {
        await tx.barberService.createMany({
          data: addedIds.map((memberId) => ({
            memberId,
            serviceId: id,
            barbershopId,
          })),
          skipDuplicates: true,
        })
      }
      return { ok: true }
    },
  )

  if (outcome.ok) revalidatePanelServices()
  return outcome
}
