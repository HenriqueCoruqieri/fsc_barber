"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  CalendarIcon,
  CreditCardIcon,
  EyeIcon,
  LayoutDashboardIcon,
  type LucideIcon,
  MenuIcon,
  ScissorsIcon,
  StoreIcon,
  UsersIcon,
  XIcon,
} from "lucide-react"
import { Avatar, AvatarFallback } from "./ui/avatar"
import { Badge } from "./ui/badge"
import { Button } from "./ui/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet"
import PanelSignOutButton from "./panel-sign-out-button"
import {
  PANEL_NAV_GROUP_LABELS,
  PANEL_NAV_ITEMS,
  type PanelNavGroup,
  type PanelNavIcon,
} from "../_constants/panel"
import { cn } from "../_lib/utils"
import type { PanelShell } from "../_data/get-panel-shell"

const NAV_ICONS: Record<PanelNavIcon, LucideIcon> = {
  dashboard: LayoutDashboardIcon,
  calendar: CalendarIcon,
  scissors: ScissorsIcon,
  users: UsersIcon,
  store: StoreIcon,
  card: CreditCardIcon,
  eye: EyeIcon,
}

const NAV_GROUPS: PanelNavGroup[] = ["management", "account"]

const NAV_ITEM_CLASS =
  "h-9 w-full justify-start gap-2.5 px-2.5 text-sm font-medium"

interface PanelMenuSheetProps {
  shell: PanelShell
}

const PanelMenuSheet = ({ shell }: PanelMenuSheetProps) => {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const isOwner = shell.role === "OWNER"
  const barberLabel = shell.barberCount === 1 ? "barbeiro" : "barbeiros"

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          size="icon"
          variant="outline"
          className="shrink-0"
          aria-label="Abrir menu"
        >
          <MenuIcon />
        </Button>
      </SheetTrigger>

      <SheetContent
        side="right"
        showCloseButton={false}
        aria-describedby={undefined}
        className="gap-0 overflow-y-auto p-0 data-[side=right]:w-[300px] data-[side=right]:max-w-[85vw] data-[side=right]:sm:max-w-[300px]"
      >
        <SheetHeader className="flex-row items-center justify-between p-4">
          <SheetTitle className="text-base font-semibold">Menu</SheetTitle>
          <SheetClose asChild>
            <Button variant="ghost" size="icon-sm">
              <XIcon />
              <span className="sr-only">Fechar menu</span>
            </Button>
          </SheetClose>
        </SheetHeader>

        <div className="flex items-center gap-3 border-b px-5 pt-1 pb-5">
          <Avatar size="lg">
            <AvatarFallback className="font-bold" aria-hidden="true">
              {shell.userInitials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-bold">{shell.userName}</p>
            {shell.userEmail && (
              <p className="text-muted-foreground truncate text-sm">
                {shell.userEmail}
              </p>
            )}
            <Badge variant={isOwner ? "default" : "outline"} className="mt-1.5">
              {shell.roleLabel}
            </Badge>
          </div>
        </div>

        <div className="border-b p-4">
          <div className="bg-muted/50 flex items-center gap-3 rounded-lg border p-2.5">
            <span
              className="bg-card flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
              aria-hidden="true"
            >
              {shell.barbershopInitials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {shell.barbershopName}
              </p>
              <p className="text-muted-foreground text-xs">
                {shell.barberCount} {barberLabel}
              </p>
            </div>
          </div>
        </div>

        {NAV_GROUPS.map((group) => {
          const label = PANEL_NAV_GROUP_LABELS[group]
          const items = PANEL_NAV_ITEMS.filter(
            (item) => item.group === group && (isOwner || !item.ownerOnly),
          )

          return (
            <nav
              key={group}
              aria-label={label}
              className="flex flex-col gap-1 border-b p-4"
            >
              <p
                aria-hidden="true"
                className="text-muted-foreground px-2.5 pb-1 text-[11px] font-bold tracking-wider uppercase"
              >
                {label}
              </p>

              {items.map((item) => {
                const Icon = NAV_ICONS[item.icon]

                if (item.comingSoon || !item.href) {
                  return (
                    <div
                      key={item.id}
                      aria-disabled="true"
                      className="text-muted-foreground flex h-9 w-full cursor-not-allowed items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium opacity-60 select-none"
                    >
                      <Icon className="size-4 shrink-0" />
                      <span className="min-w-0 flex-1 truncate">
                        {item.label}
                        <span className="sr-only">, indisponível</span>
                      </span>
                      <Badge variant="outline" className="shrink-0 text-[10px]">
                        Em breve
                      </Badge>
                    </div>
                  )
                }

                const isActive = pathname === item.href

                return (
                  <SheetClose key={item.id} asChild>
                    <Button
                      variant="ghost"
                      asChild
                      className={cn(
                        NAV_ITEM_CLASS,
                        isActive &&
                          "bg-primary/15 hover:bg-primary/20 font-semibold",
                      )}
                    >
                      <Link
                        href={item.href}
                        aria-current={isActive ? "page" : undefined}
                      >
                        <Icon className={cn(isActive && "text-primary")} />
                        {item.label}
                      </Link>
                    </Button>
                  </SheetClose>
                )
              })}
            </nav>
          )
        })}

        <div className="p-4">
          <PanelSignOutButton variant="ghost" className={NAV_ITEM_CLASS} />
        </div>
      </SheetContent>
    </Sheet>
  )
}

export default PanelMenuSheet
