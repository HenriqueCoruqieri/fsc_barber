import type { Ref } from "react"
import Link from "next/link"
import { InfoIcon } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "./ui/alert"
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar"
import { Checkbox } from "./ui/checkbox"
import type { PanelServiceTeamMember } from "../_lib/panel-services"

export const PANEL_SERVICE_BARBERS_HELP_ID = "service-barbers-help"
export const PANEL_SERVICE_BARBERS_ERROR_ID = "service-barbers-error"
export const PANEL_SERVICE_BARBERS_BLOCK_ID = "service-barbers-block"

interface PanelServiceBarbersFieldProps {
  team: PanelServiceTeamMember[]
  value: string[]
  onChange: (ids: string[]) => void
  active: boolean
  disabled: boolean
  errorMessage?: string
  blockMessage?: string
  ref?: Ref<HTMLFieldSetElement>
}

const getStatus = (member: PanelServiceTeamMember) => {
  const labels: string[] = []
  if (member.pending) labels.push("Convite pendente")
  if (!member.takesBookings) labels.push("Não atende clientes")
  return labels.join(" · ")
}

const PanelServiceBarbersField = ({
  team,
  value,
  onChange,
  active,
  disabled,
  errorMessage,
  blockMessage,
  ref,
}: PanelServiceBarbersFieldProps) => {
  const teamIds = new Set(team.map((member) => member.id))
  const checkedCount = value.filter((id) => teamIds.has(id)).length
  const describedBy = [
    PANEL_SERVICE_BARBERS_HELP_ID,
    errorMessage ? PANEL_SERVICE_BARBERS_ERROR_ID : null,
    blockMessage ? PANEL_SERVICE_BARBERS_BLOCK_ID : null,
  ]
    .filter(Boolean)
    .join(" ")

  const handleToggle = (id: string, checked: boolean) => {
    if (checked) {
      onChange(value.includes(id) ? value : [...value, id])
      return
    }
    onChange(value.filter((item) => item !== id))
  }

  return (
    <fieldset
      ref={ref}
      tabIndex={-1}
      aria-describedby={describedBy}
      aria-invalid={Boolean(errorMessage)}
      className="focus-visible:ring-ring m-0 flex min-w-0 flex-col gap-2 rounded-xl border-0 p-0 focus-visible:ring-2 focus-visible:outline-none"
    >
      <legend className="flex w-full items-baseline justify-between gap-2 p-0">
        <span className="text-sm font-medium">Barbeiros que realizam</span>
        <span className="text-muted-foreground text-xs tabular-nums">
          {checkedCount} de {team.length} marcados
        </span>
      </legend>
      <p
        id={PANEL_SERVICE_BARBERS_HELP_ID}
        className="text-muted-foreground text-xs leading-relaxed"
      >
        {active
          ? "Só os barbeiros marcados aparecem para o cliente neste serviço."
          : "Serviço inativo pode ficar sem barbeiros."}
      </p>
      {team.length === 0 ? (
        <p className="text-muted-foreground rounded-xl border border-dashed p-3 text-xs">
          Nenhum membro na equipe.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {team.map((member) => {
            const status = getStatus(member)
            return (
              <li key={member.id}>
                <label className="has-data-[state=checked]:border-primary/40 has-data-[state=checked]:bg-primary/5 flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border p-3 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60">
                  <Checkbox
                    name="memberIds"
                    checked={value.includes(member.id)}
                    onCheckedChange={(checked) =>
                      handleToggle(member.id, checked === true)
                    }
                    disabled={disabled}
                    className="shrink-0"
                  />
                  <Avatar className="size-9 shrink-0">
                    {member.image && <AvatarImage src={member.image} alt="" />}
                    <AvatarFallback
                      className="text-xs font-semibold"
                      aria-hidden="true"
                    >
                      {member.initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="min-w-0 flex-1">
                    <span
                      className="block truncate text-sm font-medium"
                      title={member.name}
                    >
                      {member.name}
                    </span>
                    {status && (
                      <span className="text-muted-foreground block truncate text-xs">
                        {status}
                      </span>
                    )}
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
      )}
      {errorMessage && (
        <p
          id={PANEL_SERVICE_BARBERS_ERROR_ID}
          role="alert"
          className="text-destructive text-sm font-medium"
        >
          {errorMessage}
        </p>
      )}
      {blockMessage && (
        <Alert
          role="alert"
          id={PANEL_SERVICE_BARBERS_BLOCK_ID}
          className="flex-col"
        >
          <InfoIcon aria-hidden="true" />
          <AlertTitle>Remoção bloqueada</AlertTitle>
          <AlertDescription>
            {blockMessage}
            <Link
              href="/panel/agenda"
              className="outline-ring mt-1.5 block rounded-sm font-medium focus-visible:outline-2"
            >
              Ver na Agenda
            </Link>
          </AlertDescription>
        </Alert>
      )}
    </fieldset>
  )
}

export default PanelServiceBarbersField
