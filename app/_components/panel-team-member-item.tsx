"use client"

import { useRef } from "react"
import {
  EllipsisIcon,
  MailWarningIcon,
  PhoneIcon,
  Trash2Icon,
} from "lucide-react"
import { Avatar, AvatarFallback } from "./ui/avatar"
import { Badge } from "./ui/badge"
import { Button } from "./ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu"
import type { PanelTeamMember } from "../_lib/panel-team"

interface PanelTeamMemberItemProps {
  member: PanelTeamMember
  onAction: (
    kind: "phone" | "remove",
    id: string,
    opener: HTMLElement | null,
  ) => void
}

const PanelTeamMemberItem = ({
  member,
  onAction,
}: PanelTeamMemberItemProps) => {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const selectedRef = useRef<"phone" | "remove" | null>(null)

  return (
    <article className="bg-card flex items-start gap-3 rounded-xl border p-4">
      <Avatar className="size-12">
        <AvatarFallback className="text-sm font-bold" aria-hidden="true">
          {member.initials}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h2 className="text-[15px] font-semibold break-words">
            {member.name}
          </h2>
          <Badge variant={member.role === "OWNER" ? "default" : "secondary"}>
            {member.roleLabel}
          </Badge>
        </div>
        <p className="text-muted-foreground mt-0.5 text-[13px] tabular-nums">
          {member.phoneLabel}
        </p>
        {member.emailUnverified && (
          <Badge variant="outline" className="mt-1.5 w-fit">
            <MailWarningIcon className="size-3" aria-hidden="true" />
            E-mail não confirmado
          </Badge>
        )}
      </div>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            ref={triggerRef}
            variant="ghost"
            size="icon"
            className="-mt-1 -mr-2 size-9 shrink-0"
            aria-label={`Mais opções para ${member.name}`}
          >
            <EllipsisIcon aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          onCloseAutoFocus={(event) => {
            const kind = selectedRef.current
            if (!kind) return
            selectedRef.current = null
            event.preventDefault()
            onAction(kind, member.id, triggerRef.current)
          }}
        >
          <DropdownMenuItem
            onSelect={() => {
              selectedRef.current = "phone"
            }}
          >
            <PhoneIcon aria-hidden="true" />
            Editar telefone
          </DropdownMenuItem>
          {member.canRemove && (
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => {
                selectedRef.current = "remove"
              }}
            >
              <Trash2Icon aria-hidden="true" />
              Remover
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </article>
  )
}

export default PanelTeamMemberItem
