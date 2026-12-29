"use client"

import { memo } from "react"
import { ptBR } from "date-fns/locale"
import { format } from "date-fns"
import { Calendar } from "./ui/calendar"
import { MAX_CLOSURE_DAYS_AHEAD } from "../_constants/closures"
import {
  addBarbershopDays,
  barbershopDayToLocalDate,
} from "../_lib/booking-schedule"

interface PanelTimeBlockDayPickerProps {
  value: string
  today: string
  onChange: (day: string) => void
}

const classNames = {
  month: "gap-3",
  month_grid: "block w-full [&>tbody]:block [&>thead]:block",
  day: "aspect-auto h-10",
  day_button: "aspect-auto h-10",
}

const PanelTimeBlockDayPicker = memo(
  ({ value, today, onChange }: PanelTimeBlockDayPickerProps) => {
    const todayDate = barbershopDayToLocalDate(today)
    const limitDate = barbershopDayToLocalDate(
      addBarbershopDays(today, MAX_CLOSURE_DAYS_AHEAD),
    )
    const selected = value ? barbershopDayToLocalDate(value) : undefined

    return (
      <Calendar
        variant="booking"
        mode="single"
        required
        locale={ptBR}
        className="p-0 [--cell-size:2.25rem] sm:[--cell-size:2.5rem]"
        classNames={classNames}
        today={todayDate}
        defaultMonth={selected ?? todayDate}
        selected={selected}
        onSelect={(date) => onChange(format(date, "yyyy-MM-dd"))}
        disabled={[{ before: todayDate }, { after: limitDate }]}
        endMonth={limitDate}
      />
    )
  },
)

PanelTimeBlockDayPicker.displayName = "PanelTimeBlockDayPicker"

export default PanelTimeBlockDayPicker
