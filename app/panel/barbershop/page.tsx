import { requireOwner } from "../../_data/get-panel-access"
import { getPanelBarbershopSettings } from "../../_data/get-panel-barbershop-settings"

const PanelBarbershopPage = async () => {
  await requireOwner()
  await getPanelBarbershopSettings()

  return (
    <div className="px-4 pt-5 pb-8">
      <h1 className="text-xl font-bold">Barbearia</h1>
      <p className="text-muted-foreground text-sm">
        Dados para os clientes e horário de funcionamento
      </p>
    </div>
  )
}

export default PanelBarbershopPage
