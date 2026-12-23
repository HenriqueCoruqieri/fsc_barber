"use client"

import Link from "next/link"
import { UsersIcon } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar"
import { Button } from "./ui/button"
import { scrollInlineIntoViewOnMount } from "../_helpers/scroll-inline-into-view-on-mount"
import { cn } from "../_lib/utils"
import type { PanelAgendaBarberChip } from "../_lib/panel-agenda"

interface PanelAgendaBarberChipsProps {
  chips: PanelAgendaBarberChip[]
  allBarbersHref: string | null
  selectedBarberId: string | null
}

const PanelAgendaBarberChips = ({
  chips,
  allBarbersHref,
  selectedBarberId,
}: PanelAgendaBarberChipsProps) => {
  const isAllActive = selectedBarberId === null
  const allContent = (
    <>
      <UsersIcon className="size-4" aria-hidden="true" />
      <span className="text-sm font-medium">Todos</span>
    </>
  )

  return (
    <nav aria-label="Filtrar por barbeiro" className="-mx-4 mt-4">
      <ul className="scrollbar-none flex flex-nowrap gap-2 overflow-x-auto overscroll-contain px-4 py-1">
        <li className="shrink-0">
          {allBarbersHref ? (
            <Button
              asChild
              variant={isAllActive ? "default" : "outline"}
              className="h-10 gap-2 rounded-full px-3"
            >
              <Link
                href={allBarbersHref}
                aria-current={isAllActive ? "page" : undefined}
                ref={isAllActive ? scrollInlineIntoViewOnMount : undefined}
              >
                {allContent}
              </Link>
            </Button>
          ) : (
            <span
              aria-current="page"
              className="bg-primary text-primary-foreground inline-flex h-10 items-center gap-2 rounded-full px-3"
            >
              {allContent}
            </span>
          )}
        </li>
        {chips.map((chip) => (
          <li key={chip.id} className="shrink-0">
            <Button
              asChild
              variant={chip.isActive ? "default" : "outline"}
              className="h-10 gap-2 rounded-full px-3"
            >
              <Link
                href={chip.href}
                title={chip.name}
                aria-current={chip.isActive ? "page" : undefined}
                ref={chip.isActive ? scrollInlineIntoViewOnMount : undefined}
              >
                <Avatar
                  className={cn(
                    "-ml-1 size-6",
                    chip.isActive && "ring-primary-foreground/40 ring-1",
                  )}
                >
                  {chip.image && <AvatarImage src={chip.image} alt="" />}
                  <AvatarFallback
                    className="bg-muted text-foreground text-[10px] font-semibold"
                    aria-hidden="true"
                  >
                    {chip.initials}
                  </AvatarFallback>
                </Avatar>
                <span className="max-w-32 truncate text-sm font-medium">
                  {chip.name}
                </span>
              </Link>
            </Button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export default PanelAgendaBarberChips
