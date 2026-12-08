import { requirePanelMember } from "../_data/get-panel-access"
import { getSession } from "../_data/get-session"

const PanelPage = async () => {
  await requirePanelMember()
  const session = await getSession()
  const firstName = session?.user?.name?.trim().split(/\s+/)[0]

  return (
    <div className="flex flex-col gap-6 p-5">
      <h1 className="text-xl font-bold">
        {firstName ? `Olá, ${firstName}!` : "Olá!"}
      </h1>
    </div>
  )
}

export default PanelPage
