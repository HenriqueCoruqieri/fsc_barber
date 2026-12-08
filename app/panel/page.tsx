import { Badge } from "../_components/ui/badge"
import PanelDashboardTabs from "../_components/panel-dashboard-tabs"
import PanelMetricCard from "../_components/panel-metric-card"
import PanelStatusCard from "../_components/panel-status-card"
import { requirePanelMember } from "../_data/get-panel-access"
import { getPanelDashboard } from "../_data/get-panel-dashboard"

const PanelPage = async () => {
  const access = await requirePanelMember()
  const { header, status, metrics, upcoming, week, serviceRanking } =
    await getPanelDashboard()

  return (
    <div className="flex flex-col gap-3 px-4 pt-5 pb-8">
      <div>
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
      <div className="mt-2">
        <PanelStatusCard status={status} />
      </div>
      <dl className="grid grid-cols-2 gap-3">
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
