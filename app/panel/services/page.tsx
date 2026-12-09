import PanelServicesList from "../../_components/panel-services-list"
import { requirePanelMember } from "../../_data/get-panel-access"
import { getPanelServices } from "../../_data/get-panel-services"

const PanelServicesPage = async () => {
  await requirePanelMember()
  const { canManage, summaryLabel, services } = await getPanelServices()

  return (
    <div className="px-4 pt-5 pb-8">
      <PanelServicesList
        summaryLabel={summaryLabel}
        services={services}
        canManage={canManage}
      />
    </div>
  )
}

export default PanelServicesPage
