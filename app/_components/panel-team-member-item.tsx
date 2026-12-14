"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  EllipsisIcon,
  InfoIcon,
  Loader2Icon,
  MailWarningIcon,
  PhoneIcon,
  Trash2Icon,
} from "lucide-react"
import { Avatar, AvatarFallback } from "./ui/avatar"
import { Alert, AlertDescription, AlertTitle } from "./ui/alert"
import { Badge } from "./ui/badge"
import { Button } from "./ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu"
import { Label } from "./ui/label"
import { Switch } from "./ui/switch"
import { updateTeamMemberTakesBookings } from "../_actions/update-team-member-takes-bookings"
import {
  PANEL_TEAM_MESSAGES,
  formatPanelTeamFutureBookings,
} from "../_constants/panel"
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
  const router = useRouter()
  const [optimistic, setOptimistic] = useState<{
    value: boolean
    from: boolean
  } | null>(null)
  const [isPending, setIsPending] = useState(false)

  const takesBookings =
    optimistic && optimistic.from === member.takesBookings
      ? optimistic.value
      : member.takesBookings
  const isBlocked = member.futureBookingsCount > 0
  const isSwitchBlocked = member.takesBookings && isBlocked
  const showAlert = isBlocked && (member.takesBookings || member.canRemove)
  const switchId = `takes-bookings-${member.id}`
  const helpId = `takes-bookings-help-${member.id}`
  const alertId = `team-block-${member.id}`
  const count = member.futureBookingsCount
  const alertTail =
    member.takesBookings && member.canRemove
      ? "deixar de atender ou remover"
      : member.takesBookings
        ? "deixar de atender"
        : "remover"

  const handleToggle = async (next: boolean) => {
    if (isPending) return
    setIsPending(true)
    setOptimistic({ value: next, from: member.takesBookings })
    try {
      const result = await updateTeamMemberTakesBookings(member.id, next)
      if (result.ok) {
        toast.success(
          next
            ? PANEL_TEAM_MESSAGES.TAKES_BOOKINGS_ON
            : PANEL_TEAM_MESSAGES.TAKES_BOOKINGS_OFF,
        )
        router.refresh()
        return
      }
      setOptimistic(null)
      if (result.code === "HAS_FUTURE_BOOKINGS" && result.futureBookingsCount) {
        toast.error(
          formatPanelTeamFutureBookings(result.futureBookingsCount, "disable"),
        )
        router.refresh()
        return
      }
      toast.error(PANEL_TEAM_MESSAGES[result.code])
      if (result.code === "NOT_FOUND") router.refresh()
    } catch (error) {
      console.error(error instanceof Error ? error.name : "unknown")
      setOptimistic(null)
      toast.error("Erro ao salvar. Tente novamente")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <article className="bg-card flex flex-col gap-3 rounded-xl border p-4">
      <div className="flex items-start gap-3">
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
                disabled={isBlocked}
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
      </div>
      <div className="bg-muted flex items-center gap-3 rounded-xl p-3.5">
        <div className="min-w-0 flex-1">
          <Label htmlFor={switchId} className="text-sm font-medium">
            Atende clientes
          </Label>
          <p id={helpId} className="text-muted-foreground mt-0.5 text-xs">
            {takesBookings
              ? "Aparece para o cliente escolher na reserva"
              : "Não aparece na reserva"}
          </p>
        </div>
        {isPending && (
          <Loader2Icon
            className="text-muted-foreground size-4 animate-spin"
            aria-hidden="true"
          />
        )}
        <Switch
          id={switchId}
          checked={takesBookings}
          disabled={isSwitchBlocked}
          aria-label={`Atende clientes: ${member.name}`}
          aria-describedby={isSwitchBlocked ? alertId : helpId}
          aria-busy={isPending}
          onCheckedChange={handleToggle}
          className={isPending ? "shrink-0 opacity-60" : "shrink-0"}
        />
      </div>
      {showAlert && (
        <Alert role="status" id={alertId} className="flex-col">
          <InfoIcon aria-hidden="true" />
          <AlertTitle>Reservas futuras</AlertTitle>
          <AlertDescription>
            {count === 1
              ? `Este barbeiro tem 1 reserva futura. Cancele-a na Agenda para ${alertTail}.`
              : `Este barbeiro tem ${count} reservas futuras. Cancele-as na Agenda para ${alertTail}.`}
            <Link
              href="/panel/agenda"
              className="outline-ring mt-1.5 block rounded-sm font-medium focus-visible:outline-2"
            >
              Ver na Agenda
            </Link>
          </AlertDescription>
        </Alert>
      )}
    </article>
  )
}

export default PanelTeamMemberItem
