import { Card } from "./ui/card"
import { cn } from "../_lib/utils"
import type { PanelDashboard } from "../_lib/panel-dashboard"

interface PanelWeekChartProps {
  week: PanelDashboard["week"]
}

const PanelWeekChart = ({ week }: PanelWeekChartProps) => {
  const max = Math.max(...week.days.map((day) => day.count))

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <Card className="min-h-40 flex-1 gap-4 p-4">
        <div className="flex shrink-0 items-center justify-between">
          <span className="text-sm font-semibold">Agendamentos</span>
          <span className="text-muted-foreground text-[13px]">
            {week.total} no total
          </span>
        </div>
        <ul
          aria-label="Agendamentos por dia da semana"
          className="flex min-h-0 flex-1 items-stretch justify-between gap-1"
        >
          {week.days.map((day) => {
            const pct = max > 0 ? (day.count / max) * 100 : 0
            return (
              <li
                key={day.label}
                className="relative flex min-w-0 flex-1 flex-col items-center gap-1.5"
              >
                <span
                  aria-hidden="true"
                  className="text-muted-foreground shrink-0 text-[11px]"
                >
                  {day.count > 0 ? day.count : "–"}
                </span>
                <div
                  aria-hidden="true"
                  className="relative min-h-0 w-full flex-1"
                >
                  <span
                    className={cn(
                      "absolute bottom-0 left-1/2 min-h-1 w-7 -translate-x-1/2 rounded-md",
                      day.isToday ? "bg-primary" : "bg-muted",
                    )}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span
                  aria-hidden="true"
                  className={cn(
                    "shrink-0 text-xs",
                    day.isToday
                      ? "text-foreground font-medium"
                      : "text-muted-foreground",
                  )}
                >
                  {day.label}
                </span>
                <span className="sr-only">
                  {day.day}: {day.count}{" "}
                  {day.count === 1 ? "agendamento" : "agendamentos"}
                  {day.isToday ? ", hoje" : ""}
                </span>
              </li>
            )
          })}
        </ul>
      </Card>
      {week.total === 0 && (
        <p className="text-muted-foreground shrink-0 text-center text-sm">
          Nenhum agendamento nesta semana
        </p>
      )}
    </div>
  )
}

export default PanelWeekChart
