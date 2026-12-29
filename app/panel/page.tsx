import { Badge } from "../_components/ui/badge"
import PanelDashboardTabs from "../_components/panel-dashboard-tabs"
import PanelMetricCard from "../_components/panel-metric-card"
import PanelStatusCard from "../_components/panel-status-card"
import PanelTimeBlockTrigger from "../_components/panel-time-block-trigger"
import { requirePanelMember } from "../_data/get-panel-access"
import { getPanelDashboard } from "../_data/get-panel-dashboard"

const PanelPage = async () => {
  const access = await requirePanelMember()
  const {
    header,
    status,
    metrics,
    upcoming,
    week,
    serviceRanking,
    canBlock,
    blockBarbers,
    today,
  } = await getPanelDashboard()

  return (
    <div className="scrollbar-none flex h-[calc(100dvh-var(--panel-header-height))] flex-col gap-3 overflow-y-auto overscroll-contain px-4 pt-5 pb-4">
      <div className="shrink-0">
        <div className="flex items-center justify-between gap-3">
          <h1 className="min-w-0 truncate text-xl font-bold">
            {header.firstName ? `Olá, ${header.firstName}!` : "Olá!"}
          </h1>
          <Badge
            variant={access.role === "OWNER" ? "default" : "outline"}
            className="shrink-0"
          >
            {header.roleLabel}
          </Badge>
        </div>
        <p className="text-muted-foreground mt-0.5 text-sm">
          {header.todayLabel}
        </p>
      </div>
      <div className="mt-2 shrink-0">
        <PanelStatusCard status={status} />
        {canBlock && (
          <PanelTimeBlockTrigger
            variant="button"
            barbers={blockBarbers}
            defaultBarberId={
              blockBarbers.length === 1 ? blockBarbers[0].id : null
            }
            defaultDay={today}
            today={today}
          />
        )}
      </div>
      <dl className="grid shrink-0 grid-cols-2 gap-3">
        {metrics.map((metric) => (
          <PanelMetricCard key={metric.id} metric={metric} />
        ))}
      </dl>
      <PanelDashboardTabs
        upcoming={upcoming}
        week={week}
        serviceRanking={serviceRanking}
      />
    </div>
  )
}

export default PanelPage
