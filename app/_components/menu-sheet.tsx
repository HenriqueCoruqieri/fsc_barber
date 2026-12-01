"use client"

import { useState } from "react"
import { MenuIcon } from "lucide-react"
import SidebarSheet from "./sidebar-sheet"
import { Button } from "./ui/button"
import { Sheet, SheetTrigger } from "./ui/sheet"

interface MenuSheetProps {
  variant?: "outline" | "secondary"
  className?: string
}

const MenuSheet = ({ variant = "outline", className }: MenuSheetProps) => {
  const [open, setOpen] = useState(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button size="icon" variant={variant} className={className}>
          <MenuIcon />
        </Button>
      </SheetTrigger>
      <SidebarSheet onClose={() => setOpen(false)} />
    </Sheet>
  )
}

export default MenuSheet
