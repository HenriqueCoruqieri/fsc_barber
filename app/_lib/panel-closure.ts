import type { PanelClosureErrorCode } from "../_constants/closures"

export type PanelClosureBadge = "CLOSED" | "PARTIAL"

export interface PanelClosureItem {
  id: string
  startDay: string
  endDay: string
  dayNumber: string
  monthLabel: string
  title: string
  detail: string
  badge: PanelClosureBadge
}

export interface PanelClosureConflict {
  id: string
  dateLabel: string
  time: string
  clientName: string
  barberName: string
  agendaHref: string
}

export type PanelClosureActionResult =
  | { ok: true }
  | {
      ok: false
      code: Exclude<PanelClosureErrorCode, "HAS_BOOKINGS">
    }
  | {
      ok: false
      code: "HAS_BOOKINGS"
      bookings: PanelClosureConflict[]
      bookingsCount: number
    }
