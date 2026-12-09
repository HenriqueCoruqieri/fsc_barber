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

  await db.barbershopService.create({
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

  revalidatePanelServices()
  return { ok: true }
}
