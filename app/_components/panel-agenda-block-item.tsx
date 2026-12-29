"use client"

import { useState } from "react"
import { LockIcon } from "lucide-react"
import PanelTimeBlockDetailSheet from "./panel-time-block-detail-sheet"
import { Badge } from "./ui/badge"
import { Sheet, SheetTrigger } from "./ui/sheet"
import type { PanelAgendaBlock } from "../_lib/panel-agenda"

interface PanelAgendaBlockItemProps {
  block: PanelAgendaBlock
  canBlock: boolean
}

const PanelAgendaBlockItem = ({
  block,
  canBlock,
}: PanelAgendaBlockItemProps) => {
  const [isSheetOpen, setIsSheetOpen] = useState(false)

  return (
    <li className="flex gap-2">
      <div className="w-11 shrink-0 pt-3">
        <p className="text-sm font-bold tabular-nums">{block.time}</p>
        <p className="text-muted-foreground text-[11px] whitespace-nowrap">
          {block.durationLabel}
        </p>
      </div>
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetTrigger asChild>
          <button
            type="button"
            aria-label={`${block.time} às ${block.endTime}, bloqueio, ${block.reason}, ${block.barberName}. Abrir detalhes`}
            className="focus-visible:outline-ring border-border bg-muted/40 text-foreground hover:bg-muted flex min-w-0 flex-1 cursor-pointer flex-col gap-1.5 rounded-xl border border-dashed p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
          >
            <span className="flex w-full items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2">
                <LockIcon
                  className="text-muted-foreground size-4 shrink-0"
                  aria-hidden="true"
                />
                <span
                  title={block.reason}
                  className="truncate text-sm font-semibold"
                >
                  {block.reason}
                </span>
              </span>
              <Badge variant="outline" className="shrink-0">
                Bloqueado
              </Badge>
            </span>
            <span className="text-muted-foreground block w-full truncate text-[13px]">
              Barbeiro: {block.barberName}
            </span>
          </button>
        </SheetTrigger>
        <PanelTimeBlockDetailSheet
          block={block}
          canBlock={canBlock}
          onOpenChange={setIsSheetOpen}
        />
      </Sheet>
    </li>
  )
}

export default PanelAgendaBlockItem
