"use server"

import { getServerSession } from "next-auth"
import { z } from "zod"
import { authOptions } from "../_lib/auth"
import {
  getBarbershopDayRange,
  isValidBarbershopDay,
} from "../_lib/booking-schedule"
import { db } from "../_lib/prisma"

const getBookingsSchema = z.object({
  serviceId: z.uuid("Serviço inválido"),
  day: z.string().refine(isValidBarbershopDay, "Data inválida"),
})

interface GetBookingsProps {
  serviceId: string
  day: string
}

export const getBookings = async (input: GetBookingsProps) => {
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id
  if (!userId) {
    return []
  }

  const parsed = getBookingsSchema.safeParse(input)
  if (!parsed.success) {
    throw new Error("Dados inválidos")
  }
  const { day, serviceId } = parsed.data
  const { start, end } = getBarbershopDayRange(day)

  const service = await db.barbershopService.findUnique({
    where: { id: serviceId },
    select: { barbershopId: true },
  })
  if (!service) {
    return []
  }

  return db.booking.findMany({
    where: {
      date: {
        gte: start,
        lt: end,
      },
      barbershopId: service.barbershopId,
    },
    select: { date: true },
  })
}
