import { BarbershopRole } from "@prisma/client"
import type { PanelAccess } from "./get-panel-access"
import { getSession } from "./get-session"
import { db } from "../_lib/prisma"
import { PANEL_ROLE_LABELS } from "../_constants/panel"

export interface PanelShell {
  userName: string
  userEmail: string | null
  userInitials: string
  role: BarbershopRole
  roleLabel: string
  barbershopName: string
  barbershopInitials: string
  barberCount: number
}

const getInitials = (value: string) => {
  const words = value.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return "?"
  if (words.length === 1) return words[0].charAt(0).toUpperCase()
  return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase()
}

export const getPanelShell = async (
  access: Exclude<PanelAccess, { status: "none" }>,
): Promise<PanelShell> => {
  const session = await getSession()
  const name = session?.user?.name?.trim()
  const email = session?.user?.email?.trim() || null
  const displayName = name || email || "Usuário"

  const barberCount = await db.barbershopMember.count({
    where: { barbershopId: access.barbershopId, role: "BARBER" },
  })

  return {
    userName: displayName,
    userEmail: name ? email : null,
    userInitials: getInitials(displayName),
    role: access.role,
    roleLabel: PANEL_ROLE_LABELS[access.role],
    barbershopName: access.barbershopName,
    barbershopInitials: getInitials(access.barbershopName),
    barberCount,
  }
}
