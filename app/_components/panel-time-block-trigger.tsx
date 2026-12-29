"use client"

import { useRef, useState } from "react"
import { LockIcon } from "lucide-react"
import PanelTimeBlockSheet from "./panel-time-block-sheet"
import { Button } from "./ui/button"
import type { PanelTimeBlockBarber } from "../_lib/panel-time-block"

interface PanelTimeBlockTriggerProps {
  variant: "icon" | "button"
  barbers: PanelTimeBlockBarber[]
  defaultBarberId: string | null
  defaultDay: string
  today: string
}

const PanelTimeBlockTrigger = ({
  variant,
  barbers,
  defaultBarberId,
  defaultDay,
  today,
}: PanelTimeBlockTriggerProps) => {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [openCount, setOpenCount] = useState(0)

  if (barbers.length === 0) return null

  const handleOpen = () => {
    setOpenCount((count) => count + 1)
    setOpen(true)
  }

  return (
    <>
      {variant === "icon" ? (
        <Button
          ref={buttonRef}
          type="button"
          variant="outline"
          size="icon"
          className="size-10 shrink-0"
          aria-label="Bloquear horário"
          onClick={handleOpen}
        >
          <LockIcon className="size-4" aria-hidden="true" />
        </Button>
      ) : (
        <Button
          ref={buttonRef}
          type="button"
          variant="outline"
          size="sm"
          className="mt-3 w-full sm:w-auto"
          onClick={handleOpen}
        >
          <LockIcon aria-hidden="true" />
          Bloquear horário
        </Button>
      )}
      <PanelTimeBlockSheet
        key={openCount}
        open={open}
        onOpenChange={setOpen}
        returnFocusRef={buttonRef}
        barbers={barbers}
        defaultBarberId={defaultBarberId}
        defaultDay={defaultDay}
        today={today}
      />
    </>
  )
}

export default PanelTimeBlockTrigger
