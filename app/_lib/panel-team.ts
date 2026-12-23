import { getBarbershopDay } from "./booking-schedule"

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

const getCalendarDayDiff = (fromDay: string, toDay: string) => {
  const [fromYear, fromMonth, fromDate] = fromDay.split("-").map(Number)
  const [toYear, toMonth, toDate] = toDay.split("-").map(Number)
  return Math.round(
    (Date.UTC(toYear, toMonth - 1, toDate) -
      Date.UTC(fromYear, fromMonth - 1, fromDate)) /
      DAY_MS,
  )
}

export const getPanelTeamExpiresLabel = (expires: Date | null, now: Date) => {
  if (!expires || expires.getTime() <= now.getTime()) {
    return { expiresLabel: "Convite expirado", expired: true }
  }
  const days = getCalendarDayDiff(
    getBarbershopDay(now),
    getBarbershopDay(expires),
  )
  const expiresLabel =
    days <= 0
      ? "expira hoje"
      : days === 1
        ? "expira amanhã"
        : `expira em ${days} dias`
  return { expiresLabel, expired: false }
}

export const comparePanelTeamMembers = (
  a: Pick<PanelTeamMember, "role" | "name">,
  b: Pick<PanelTeamMember, "role" | "name">,
) => {
  if (a.role !== b.role) return a.role === "OWNER" ? -1 : 1
  return a.name.localeCompare(b.name, "pt-BR")
}

export const isPanelPendingMember = (
  hasPassword: boolean,
  accountCount: number,
) => !hasPassword && accountCount === 0
