"use client"

import { ComponentProps } from "react"
import { signOut } from "next-auth/react"
import { LogOutIcon } from "lucide-react"
import { Button } from "./ui/button"
import { cn } from "../_lib/utils"

interface PanelSignOutButtonProps {
  className?: string
  variant?: ComponentProps<typeof Button>["variant"]
}

const PanelSignOutButton = ({
  className,
  variant = "outline",
}: PanelSignOutButtonProps) => {
  const handleSignOutClick = () => signOut({ callbackUrl: "/" })

  return (
    <Button
      variant={variant}
      className={cn("w-full", className)}
      onClick={handleSignOutClick}
    >
      <LogOutIcon />
      Sair
    </Button>
  )
}

export default PanelSignOutButton
