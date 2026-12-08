import { requirePanelMember } from "../_data/get-panel-access"
import { getPanelShell } from "../_data/get-panel-shell"
import PanelHeader from "../_components/panel-header"

interface PanelLayoutProps {
  children: React.ReactNode
}

const PanelLayout = async ({ children }: PanelLayoutProps) => {
  const access = await requirePanelMember()
  const shell = await getPanelShell(access)

  return (
    <div className="flex min-h-dvh flex-col [--panel-header-height:73px]">
      <PanelHeader shell={shell} />
      <main className="mx-auto w-full max-w-md flex-1">{children}</main>
    </div>
  )
}

export default PanelLayout
