import { requirePanelMember } from "../_data/get-panel-access"

interface PanelLayoutProps {
  children: React.ReactNode
}

const PanelLayout = async ({ children }: PanelLayoutProps) => {
  await requirePanelMember()
  return <>{children}</>
}

export default PanelLayout
