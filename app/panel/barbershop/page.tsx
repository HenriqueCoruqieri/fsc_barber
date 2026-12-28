import PanelBarbershopForm from "../../_components/panel-barbershop-form"
import { requireOwner } from "../../_data/get-panel-access"
import { getPanelClosures } from "../../_data/get-panel-closures"
import { getPanelBarbershopSettings } from "../../_data/get-panel-barbershop-settings"

const PanelBarbershopPage = async () => {
  await requireOwner()
  const [settings, closures] = await Promise.all([
    getPanelBarbershopSettings(),
    getPanelClosures(),
  ])

  return (
    <div className="px-4 pt-5 pb-8">
      <h1 className="text-xl font-bold">Barbearia</h1>
      <p className="text-muted-foreground text-sm">
        Dados para os clientes e horário de funcionamento
      </p>
      <PanelBarbershopForm settings={settings} closures={closures} />
    </div>
  )
}

export default PanelBarbershopPage
