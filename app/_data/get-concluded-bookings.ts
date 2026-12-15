import { getServerSession } from "next-auth"
import { db } from "../_lib/prisma"
import { Session } from "@prisma/client"
import { authOptions } from "../_lib/auth"
import {
  clientBookingInclude,
  toClientBooking,
  type ClientBooking,
} from "../_lib/client-booking"

export const getConcludedBookings = async (): Promise<ClientBooking[]> => {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return []
  }

  const bookings = await db.booking.findMany({
    where: {
      userId: (session.user as Session).id,
      date: {
        lt: new Date(),
      },
    },
    include: clientBookingInclude,
    orderBy: {
      date: "asc",
    },
  })

  return bookings.map(toClientBooking)
}
