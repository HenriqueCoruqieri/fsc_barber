"use client"

import { signOut } from "next-auth/react"
import { LogOutIcon } from "lucide-react"
import { Button } from "./ui/button"

const PanelSignOutButton = () => {
  const handleSignOutClick = () => signOut({ callbackUrl: "/" })

  return (
    <Button variant="outline" className="w-full" onClick={handleSignOutClick}>
      <LogOutIcon />
      Sair
    </Button>
  )
}

export default PanelSignOutButton
