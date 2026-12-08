import { PlusIcon } from "lucide-react"
import PanelServicesList from "../../_components/panel-services-list"
import { Button } from "../../_components/ui/button"
import { requirePanelMember } from "../../_data/get-panel-access"
import { getPanelServices } from "../../_data/get-panel-services"

const PanelServicesPage = async () => {
  await requirePanelMember()
  const { canManage, summaryLabel, services } = await getPanelServices()

  return (
    <div className="flex flex-col gap-4 px-4 pt-5 pb-8">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold">Serviços e preços</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">{summaryLabel}</p>
        </div>
        {canManage && (
          <Button disabled className="h-9 shrink-0">
            <PlusIcon aria-hidden="true" />
            Novo
          </Button>
        )}
      </div>
      <PanelServicesList services={services} canManage={canManage} />
    </div>
  )
}

export default PanelServicesPage
