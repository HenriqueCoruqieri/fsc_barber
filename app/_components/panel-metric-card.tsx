import { Card } from "./ui/card"
import type { PanelMetric } from "../_lib/panel-dashboard"

interface PanelMetricCardProps {
  metric: PanelMetric
}

const PanelMetricCard = ({ metric }: PanelMetricCardProps) => {
  return (
    <Card className="min-w-0 gap-1.5 px-3.5 py-3.5">
      <dt className="text-muted-foreground text-xs">{metric.label}</dt>
      <dd className="truncate text-xl font-bold">{metric.value}</dd>
      {metric.hint && (
        <dd className="text-muted-foreground truncate text-[11px]">
          {metric.hint}
        </dd>
      )}
    </Card>
  )
}

export default PanelMetricCard
