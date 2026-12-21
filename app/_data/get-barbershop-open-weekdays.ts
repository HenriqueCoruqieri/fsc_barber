import { db } from "../_lib/prisma"

export const getBarbershopOpenWeekdays = async (
  barbershopId: string,
): Promise<number[]> => {
  const hours = await db.barbershopOpeningHour.findMany({
    where: {
      barbershopId,
      opensAt: { not: null },
      closesAt: { not: null },
    },
    select: { weekday: true },
    orderBy: { weekday: "asc" },
  })
  return hours.map((hour) => hour.weekday)
}
