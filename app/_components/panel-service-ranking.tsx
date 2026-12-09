import { Badge } from "./ui/badge"
import { Card } from "./ui/card"
import type { PanelDashboard } from "../_lib/panel-dashboard"

interface PanelServiceRankingProps {
  ranking: PanelDashboard["serviceRanking"]
}

const PanelServiceRanking = ({ ranking }: PanelServiceRankingProps) => {
  const top = ranking[0]?.count ?? 0

  return (
    <div
      role="region"
      aria-label="Serviços mais agendados no mês"
      tabIndex={0}
      className="scrollbar-none focus-visible:outline-ring max-h-[calc(var(--item-h)*3.5+var(--item-gap)*3)] overflow-y-auto overscroll-contain rounded-xl px-px outline-offset-2 [--item-gap:0.75rem] [--item-h:4rem] focus-visible:outline-2"
    >
      <ul className="flex flex-col gap-(--item-gap)">
        {ranking.map((service) => {
          const pct = top > 0 ? (service.count / top) * 100 : 0
          return (
            <li key={service.serviceId} className="h-(--item-h) shrink-0">
              <Card className="h-full justify-center gap-2 px-4 py-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="min-w-0 truncate text-sm font-medium">
                      {service.name}
                    </span>
                    {!service.active && (
                      <Badge variant="secondary" className="shrink-0">
                        Inativo
                      </Badge>
                    )}
                  </span>
                  <span className="text-muted-foreground shrink-0 text-[13px]">
                    {service.count} agend.
                  </span>
                </div>
                <div aria-hidden="true" className="bg-muted h-1.5 rounded-full">
                  <div
                    className="bg-primary h-1.5 rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </Card>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default PanelServiceRanking
