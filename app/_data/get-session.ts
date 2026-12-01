import { cache } from "react"
import { getServerSession } from "next-auth"
import { authOptions } from "../_lib/auth"

export const getSession = cache(() => getServerSession(authOptions))
