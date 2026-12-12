import { getServerSession } from "next-auth"
import { db } from "../_lib/prisma"
import { Session } from "@prisma/client"
import { authOptions } from "../_lib/auth"

export const getConcludedBookings = async () => {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return []
  }

  return db.booking.findMany({
    where: {
      userId: (session.user as Session).id,
      date: {
        lt: new Date(),
      },
    },
    include: {
      barber: { select: { name: true } },
      service: {
        include: {
          barbershop: true,
        },
      },
    },
    orderBy: {
      date: "asc",
    },
  })
}
