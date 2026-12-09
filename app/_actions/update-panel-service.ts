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
      return { ok: true }
    },
  )

  if (outcome.ok) revalidatePanelServices()
  return outcome
}
