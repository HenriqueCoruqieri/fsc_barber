import { Trash2Icon } from "lucide-react"
import { Badge } from "./ui/badge"
import { Button } from "./ui/button"
import type { PanelClosureItem as PanelClosureItemData } from "../_lib/panel-closure"

interface PanelClosureItemProps {
  closure: PanelClosureItemData
  onRemove: (closure: PanelClosureItemData, trigger: HTMLElement) => void
}

const PanelClosureItem = ({ closure, onRemove }: PanelClosureItemProps) => {
  return (
    <li className="flex items-start gap-3 border-t py-3 first:mt-0">
      <div className="bg-muted flex size-12 shrink-0 flex-col items-center justify-center rounded-lg">
        <span className="text-lg leading-none font-semibold tabular-nums">
          {closure.dayNumber}
        </span>
        <span className="text-muted-foreground text-[11px] uppercase">
          {closure.monthLabel}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p
          className="line-clamp-2 text-sm font-medium break-words"
          title={closure.title}
        >
          {closure.title}
        </p>
        <p className="text-muted-foreground mt-0.5 text-[13px]">
          {closure.detail}
        </p>
        <Badge
          className="mt-1.5"
          variant={closure.badge === "CLOSED" ? "destructive" : "secondary"}
        >
          {closure.badge === "CLOSED" ? "Fechado" : "Parcial"}
        </Badge>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-10 shrink-0"
        aria-label={`Remover fechamento ${closure.title}`}
        onClick={(event) => onRemove(closure, event.currentTarget)}
      >
        <Trash2Icon className="size-4" aria-hidden="true" />
      </Button>
    </li>
  )
}

export default PanelClosureItem
