import { requirePanelMember } from "../_data/get-panel-access"
import { getSession } from "../_data/get-session"
import { PANEL_ROLE_LABELS } from "../_constants/panel"

const PanelPage = async () => {
  const access = await requirePanelMember()
  const session = await getSession()

  return (
    <div className="p-4">
      <h1 className="text-xl font-bold">
        Olá, {session?.user?.name?.split(" ")[0]}!
      </h1>
      <p>{access.barbershopName}</p>
      <p>{PANEL_ROLE_LABELS[access.role]}</p>
    </div>
  )
}

export default PanelPage
