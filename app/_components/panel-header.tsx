import Image from "next/image"
import Link from "next/link"
import PanelMenu from "./panel-menu"
import { PANEL_HOME_PATH } from "../_constants/panel"
import type { PanelShell } from "../_data/get-panel-shell"

interface PanelHeaderProps {
  shell: PanelShell
}

const PanelHeader = ({ shell }: PanelHeaderProps) => {
  return (
    <header className="bg-card sticky top-0 z-40 h-(--panel-header-height) shrink-0 border-b">
      <div className="mx-auto flex h-full w-full max-w-md items-center justify-between gap-3 px-5">
        <Link href={PANEL_HOME_PATH} className="min-w-0 shrink">
          <Image alt="FSC Barber" src="/logo.png" height={18} width={120} />
        </Link>

        <PanelMenu shell={shell} />
      </div>
    </header>
  )
}

export default PanelHeader
