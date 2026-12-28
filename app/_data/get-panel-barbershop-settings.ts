import { cache } from "react"
import { db } from "../_lib/prisma"
import { formatTime } from "../_lib/booking-schedule"
import {
  PANEL_BARBERSHOP_DEFAULT_CLOSES_AT,
  PANEL_BARBERSHOP_DEFAULT_OPENS_AT,
  PANEL_BARBERSHOP_WEEKDAYS,
  type PanelBarbershopSettings,
} from "../_lib/panel-barbershop-settings"
import { requireOwner } from "./get-panel-access"

export const getPanelBarbershopSettings = cache(
  async (): Promise<PanelBarbershopSettings> => {
    const { barbershopId } = await requireOwner()

    const barbershop = await db.barbershop.findUnique({
      where: { id: barbershopId },
      select: {
        name: true,
        description: true,
        address: true,
        imageUrl: true,
        phones: true,
        slotIntervalMinutes: true,
        minBookingLeadMinutes: true,
        bookingWindowDays: true,
        cancellationDeadlineMinutes: true,
        openingHours: {
          select: { weekday: true, opensAt: true, closesAt: true },
        },
      },
    })

    if (!barbershop) {
      throw new Error("Barbearia do vínculo não encontrada")
    }

    const openingDays = PANEL_BARBERSHOP_WEEKDAYS.map(({ weekday, label }) => {
      const row = barbershop.openingHours.find(
        (hour) => hour.weekday === weekday,
      )
      if (row && row.opensAt !== null && row.closesAt !== null) {
        return {
          weekday,
          label,
          open: true,
          opensAt: formatTime(row.opensAt),
          closesAt: formatTime(row.closesAt),
        }
      }
      return {
        weekday,
        label,
        open: false,
        opensAt: PANEL_BARBERSHOP_DEFAULT_OPENS_AT,
        closesAt: PANEL_BARBERSHOP_DEFAULT_CLOSES_AT,
      }
    })

    return {
      barbershopId,
      name: barbershop.name,
      description: barbershop.description,
      address: barbershop.address,
      imageUrl: barbershop.imageUrl,
      phones: barbershop.phones,
      slotIntervalMinutes: barbershop.slotIntervalMinutes,
      minBookingLeadMinutes: barbershop.minBookingLeadMinutes,
      bookingWindowDays: barbershop.bookingWindowDays,
      cancellationDeadlineMinutes: barbershop.cancellationDeadlineMinutes,
      openingDays,
    }
  },
)
