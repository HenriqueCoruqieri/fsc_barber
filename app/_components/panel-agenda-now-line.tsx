"use client"

import { scrollIntoViewOnMount } from "../_helpers/scroll-into-view-on-mount"

interface PanelAgendaNowLineProps {
  time: string
}

const PanelAgendaNowLine = ({ time }: PanelAgendaNowLineProps) => {
  return (
    <li
      ref={scrollIntoViewOnMount}
      role="separator"
      aria-label={`Agora, ${time}`}
      className="flex items-center gap-2"
    >
      <span
        className="text-destructive w-11 shrink-0 text-xs font-bold tabular-nums"
        aria-hidden="true"
      >
        {time}
      </span>
      <span
        className="bg-destructive size-2 shrink-0 rounded-full"
        aria-hidden="true"
      />
      <span className="bg-destructive h-0.5 flex-1" aria-hidden="true" />
    </li>
  )
}

export default PanelAgendaNowLine
