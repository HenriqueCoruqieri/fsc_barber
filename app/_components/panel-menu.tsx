"use client"

import { usePathname } from "next/navigation"
import PanelMenuSheet from "./panel-menu-sheet"
import type { PanelShell } from "../_data/get-panel-shell"

interface PanelMenuProps {
  shell: PanelShell
}

const PanelMenu = ({ shell }: PanelMenuProps) => {
  const pathname = usePathname()

  return <PanelMenuSheet key={pathname} shell={shell} />
}

export default PanelMenu
