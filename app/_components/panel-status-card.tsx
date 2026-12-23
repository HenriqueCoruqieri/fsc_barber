import { Card } from "./ui/card"
import { cn } from "../_lib/utils"
import type { PanelDashboard } from "../_lib/panel-dashboard"

interface PanelStatusCardProps {
  status: PanelDashboard["status"]
}

const PanelStatusCard = ({ status }: PanelStatusCardProps) => {
  return (
    <Card className="gap-3 p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className={cn(
              "size-2 shrink-0 rounded-full",
              status.isOpen ? "bg-primary" : "bg-muted-foreground",
            )}
          />
          <span className="truncate text-sm font-semibold">
            {status.isOpen ? "Barbearia aberta" : "Barbearia fechada"}
          </span>
        </div>
        <span className="text-muted-foreground shrink-0 text-[13px]">
          {status.hoursLabel ?? "Fechada hoje"}
        </span>
      </div>
      {status.isOpen ? (
        <p className="text-muted-foreground text-[13px]">
          {status.noBarbers ? (
            "Nenhum barbeiro atendendo"
          ) : status.nextFreeTime ? (
            <>
              Próximo horário livre:{" "}
              <span className="text-foreground font-medium">
                {status.nextFreeTime}
              </span>
              {status.nextFreeBarbersLabel ? (
                <span className="break-words">
                  {" "}
                  {status.nextFreeBarbersLabel}
                </span>
              ) : null}
            </>
          ) : (
            "Sem horários livres hoje"
          )}
        </p>
      ) : null}
    </Card>
  )
}

export default PanelStatusCard
