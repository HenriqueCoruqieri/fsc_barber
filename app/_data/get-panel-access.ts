import { cache } from "react"
import { redirect } from "next/navigation"
import { BarbershopRole } from "@prisma/client"
import { getSession } from "./get-session"
import { db } from "../_lib/prisma"

export type PanelAccess =
  | { status: "none" }
  | {
      status: "unverified" | "ok"
      role: BarbershopRole
      userId: string
      memberId: string
      barbershopId: string
      barbershopName: string
    }

export const getPanelAccess = cache(async (): Promise<PanelAccess> => {
  const session = await getSession()
  const userId = (session?.user as { id?: string } | undefined)?.id
  if (!userId) return { status: "none" }

  const [member, unverifiedCount] = await Promise.all([
    db.barbershopMember.findUnique({
      where: { userId },
      select: {
        id: true,
        role: true,
        barbershop: { select: { id: true, name: true } },
      },
    }),
    db.user.count({
      where: { id: userId, password: { not: null }, emailVerified: null },
    }),
  ])
  if (!member) return { status: "none" }

  return {
    status: unverifiedCount > 0 ? "unverified" : "ok",
    role: member.role,
    userId,
    memberId: member.id,
    barbershopId: member.barbershop.id,
    barbershopName: member.barbershop.name,
  }
})

export type PanelActionAccess =
  | { ok: true; access: Exclude<PanelAccess, { status: "none" }> }
  | { ok: false; code: "UNAUTHENTICATED" | "FORBIDDEN" }

interface PanelActionAccessOptions {
  ownerOnly?: boolean
}

export const getPanelActionAccess = async ({
  ownerOnly = false,
}: PanelActionAccessOptions = {}): Promise<PanelActionAccess> => {
  const session = await getSession()
  const userId = (session?.user as { id?: string } | undefined)?.id
  if (!userId) return { ok: false, code: "UNAUTHENTICATED" }

  const access = await getPanelAccess()
  if (access.status !== "ok" || (ownerOnly && access.role !== "OWNER")) {
    return { ok: false, code: "FORBIDDEN" }
  }
  return { ok: true, access }
}

export const requirePanelMember = async () => {
  const access = await getPanelAccess()
  if (access.status !== "ok") redirect("/")
  return access
}

export const requireOwner = async () => {
  const access = await requirePanelMember()
  if (access.role !== "OWNER") redirect("/panel")
  return access
}
