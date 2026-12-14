export const PANEL_TEAM_PENDING_LIMIT = 10

export interface PanelTeamMember {
  id: string
  name: string
  initials: string
  phoneLabel: string
  phoneInput: string
  role: "OWNER" | "BARBER"
  roleLabel: string
  emailUnverified: boolean
  canRemove: boolean
  takesBookings: boolean
  futureBookingsCount: number
}

export interface PanelTeamInvite {
  id: string
  name: string
  email: string
  phoneInput: string
  expiresLabel: string
  expired: boolean
}

export interface PanelTeam {
  members: PanelTeamMember[]
  invites: PanelTeamInvite[]
  pendingLimit: number
}

const DAY_MS = 24 * 60 * 60 * 1000

export const getPanelTeamExpiresLabel = (expires: Date | null, now: Date) => {
  if (!expires || expires.getTime() <= now.getTime()) {
    return { expiresLabel: "Convite expirado", expired: true }
  }
  const remainingMs = expires.getTime() - now.getTime()
  if (remainingMs < DAY_MS) {
    return { expiresLabel: "expira hoje", expired: false }
  }
  const days = Math.ceil(remainingMs / DAY_MS)
  return {
    expiresLabel: days === 1 ? "expira em 1 dia" : `expira em ${days} dias`,
    expired: false,
  }
}

export const comparePanelTeamMembers = (
  a: Pick<PanelTeamMember, "role" | "name">,
  b: Pick<PanelTeamMember, "role" | "name">,
) => {
  if (a.role !== b.role) return a.role === "OWNER" ? -1 : 1
  return a.name.localeCompare(b.name, "pt-BR")
}
