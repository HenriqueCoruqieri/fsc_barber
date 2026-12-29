import type { PanelTimeBlockErrorCode } from "../_constants/time-blocks"
import type { PanelClosureConflict } from "./panel-closure"

export interface PanelTimeBlockBarber {
  id: string
  name: string
}

export type PanelTimeBlockActionResult =
  | { ok: true }
  | {
      ok: false
      code: Exclude<PanelTimeBlockErrorCode, "HAS_BOOKINGS" | "OUTSIDE_HOURS">
    }
  | { ok: false; code: "OUTSIDE_HOURS"; message: string }
  | {
      ok: false
      code: "HAS_BOOKINGS"
      bookings: PanelClosureConflict[]
      bookingsCount: number
    }
