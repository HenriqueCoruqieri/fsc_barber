import { Card } from "./ui/card"
import { cn } from "../_lib/utils"
import type { PanelDashboard } from "../_lib/panel-dashboard"

interface PanelWeekChartProps {
  week: PanelDashboard["week"]
}

const PanelWeekChart = ({ week }: PanelWeekChartProps) => {
  const max = Math.max(...week.days.map((day) => day.count))

  return (
    <div className="flex flex-col gap-3">
      <Card className="gap-4 p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">Agendamentos</span>
          <span className="text-muted-foreground text-[13px]">
            {week.total} no total
          </span>
        </div>
        <ul
          aria-label="Agendamentos por dia da semana"
          className="flex items-end justify-between gap-1"
        >
          {week.days.map((day) => {
            const pct = max > 0 ? (day.count / max) * 100 : 0
            return (
              <li
                key={day.label}
                className="flex flex-1 flex-col items-center gap-1.5"
              >
                <span
                  aria-hidden="true"
                  className="text-muted-foreground text-[11px]"
                >
                  {day.count > 0 ? day.count : "–"}
                </span>
                <div
                  aria-hidden="true"
                  className="flex h-24 w-full items-end justify-center"
                >
                  <span
                    className={cn(
                      "min-h-1 w-7 rounded-md",
                      day.isToday ? "bg-primary" : "bg-muted",
                    )}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span
                  aria-hidden="true"
                  className={cn(
                    "text-xs",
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
        <p className="text-muted-foreground text-center text-sm">
          Nenhum agendamento nesta semana
        </p>
      )}
    </div>
  )
}

export default PanelWeekChart
