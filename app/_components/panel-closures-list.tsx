"use client"

import { useRef, useState } from "react"
import { CalendarOffIcon, PlusIcon } from "lucide-react"
import PanelClosureItem from "./panel-closure-item"
import PanelClosureRemoveDialog from "./panel-closure-remove-dialog"
import PanelClosureSheet from "./panel-closure-sheet"
import { Button } from "./ui/button"
import type { PanelClosureItem as PanelClosureItemData } from "../_lib/panel-closure"

interface PanelClosuresListProps {
  closures: PanelClosureItemData[]
}

const PanelClosuresList = ({ closures }: PanelClosuresListProps) => {
  const addRef = useRef<HTMLButtonElement>(null)
  const removeReturnFocusRef = useRef<HTMLElement | null>(null)
  const [sheet, setSheet] = useState({ open: false, key: 0 })
  const [removeTarget, setRemoveTarget] = useState<PanelClosureItemData | null>(
    null,
  )

  return (
    <div className="bg-card rounded-xl border p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">Dias fechados</h2>
          <p className="text-muted-foreground mt-0.5 text-[13px]">
            Datas em que a barbearia não abre ou abre em horário reduzido. Salvo
            na hora, sem &quot;Salvar alterações&quot;.
          </p>
        </div>
        <Button
          ref={addRef}
          type="button"
          size="sm"
          className="shrink-0"
          aria-label="Adicionar fechamento"
          onClick={() =>
            setSheet((current) => ({ open: true, key: current.key + 1 }))
          }
        >
          <PlusIcon aria-hidden="true" />
          Adicionar
        </Button>
      </div>
      {closures.length === 0 ? (
        <div className="text-muted-foreground mt-3 flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center">
          <CalendarOffIcon className="size-6" aria-hidden="true" />
          <p className="text-foreground text-sm font-medium">
            Nenhum dia fechado programado.
          </p>
          <p className="text-xs">
            Feriados, férias ou um horário especial aparecem aqui.
          </p>
        </div>
      ) : (
        <ul className="mt-3 flex flex-col">
          {closures.map((closure) => (
            <PanelClosureItem
              key={closure.id}
              closure={closure}
              onRemove={(target, trigger) => {
                removeReturnFocusRef.current = trigger
                setRemoveTarget(target)
              }}
            />
          ))}
        </ul>
      )}
      <PanelClosureSheet
        key={sheet.key}
        open={sheet.open}
        returnFocusRef={addRef}
        onOpenChange={(open) => setSheet((current) => ({ ...current, open }))}
      />
      {removeTarget && (
        <PanelClosureRemoveDialog
          key={removeTarget.id}
          closure={removeTarget}
          returnFocusRef={removeReturnFocusRef}
          addButtonRef={addRef}
          onClose={() => setRemoveTarget(null)}
        />
      )}
    </div>
  )
}

export default PanelClosuresList
