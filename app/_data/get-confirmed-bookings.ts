import { getServerSession } from "next-auth"
import { authOptions } from "../_lib/auth"
import { db } from "../_lib/prisma"
import { User } from "@prisma/client"
import {
  clientBookingInclude,
  toClientBooking,
  type ClientBooking,
} from "../_lib/client-booking"

export const getConfirmedBookings = async (): Promise<ClientBooking[]> => {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    return []
  }

  const bookings = await db.booking.findMany({
    where: {
      userId: (session.user as User).id,
      date: {
        gte: new Date(),
      },
    },
    include: clientBookingInclude,
    orderBy: {
      date: "asc",
    },
  })

  return bookings.map(toClientBooking)
}
