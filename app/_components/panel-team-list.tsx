"use client"

import { useRef, useState } from "react"
import { MailIcon, UserPlusIcon } from "lucide-react"
import PanelTeamInviteItem from "./panel-team-invite-item"
import PanelTeamInviteSheet from "./panel-team-invite-sheet"
import PanelTeamMemberItem from "./panel-team-member-item"
import PanelTeamPhoneDialog from "./panel-team-phone-dialog"
import PanelTeamRemoveDialog from "./panel-team-remove-dialog"
import { Button } from "./ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs"
import type { PanelTeamInvite, PanelTeamMember } from "../_lib/panel-team"

type PanelTeamTab = "ativos" | "convites"

interface PanelTeamListProps {
  members: PanelTeamMember[]
  invites: PanelTeamInvite[]
  pendingLimit: number
}

const PanelTeamList = ({
  members,
  invites,
  pendingLimit,
}: PanelTeamListProps) => {
  const [tab, setTab] = useState<PanelTeamTab>("ativos")
  const [invite, setInvite] = useState({ open: false, key: 0 })
  const [dialog, setDialog] = useState<{
    kind: "phone" | "remove" | null
    memberId: string
    key: number
  }>({ kind: null, memberId: "", key: 0 })
  const openerRef = useRef<HTMLElement | null>(null)
  const inviteButtonRef = useRef<HTMLButtonElement>(null)

  const [removeTarget, setRemoveTarget] = useState<{
    open: boolean
    key: number
    id: string
    label: string
    invite: boolean
  }>({ open: false, key: 0, id: "", label: "", invite: false })

  const selectedMember =
    members.find((member) => member.id === dialog.memberId) ?? null

  const handleOpenInvite = (opener: HTMLElement) => {
    openerRef.current = opener
    setInvite((current) => ({ open: true, key: current.key + 1 }))
  }

  const handleMemberAction = (
    kind: "phone" | "remove",
    id: string,
    opener: HTMLElement | null,
  ) => {
    openerRef.current = opener
    if (kind === "remove") {
      const member = members.find((item) => item.id === id)
      if (!member) return
      setRemoveTarget((current) => ({
        open: true,
        key: current.key + 1,
        id,
        label: member.name,
        invite: false,
      }))
      return
    }
    setDialog((current) => ({ kind, memberId: id, key: current.key + 1 }))
  }

  const handleCancelInvite = (id: string, opener: HTMLElement | null) => {
    const item = invites.find((entry) => entry.id === id)
    if (!item) return
    openerRef.current = opener
    setRemoveTarget((current) => ({
      open: true,
      key: current.key + 1,
      id,
      label: item.email,
      invite: true,
    }))
  }

  const summary =
    tab === "ativos"
      ? `${members.length} ${members.length === 1 ? "barbeiro ativo" : "barbeiros ativos"}`
      : invites.length === 0
        ? "Nenhum convite pendente"
        : `${invites.length} ${invites.length === 1 ? "convite pendente" : "convites pendentes"}`

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-xl font-bold">Barbeiros</h1>
        <Button
          ref={inviteButtonRef}
          className="h-9 shrink-0"
          onClick={(event) => handleOpenInvite(event.currentTarget)}
        >
          <UserPlusIcon aria-hidden="true" />
          Convidar
        </Button>
      </div>
      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as PanelTeamTab)}
        className="gap-4"
      >
        <TabsList className="w-full group-data-horizontal/tabs:h-10">
          <TabsTrigger value="ativos" className="px-1 text-[13px]">
            <span className="truncate">Ativos ({members.length})</span>
          </TabsTrigger>
          <TabsTrigger value="convites" className="px-1 text-[13px]">
            <span className="truncate">Convites ({invites.length})</span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value={tab} tabIndex={-1} className="mt-0">
          <p className="sr-only" aria-live="polite">
            {summary}
          </p>
          {tab === "ativos" ? (
            <ul className="flex flex-col gap-3">
              {members.map((member) => (
                <li key={member.id}>
                  <PanelTeamMemberItem
                    member={member}
                    onAction={handleMemberAction}
                  />
                </li>
              ))}
            </ul>
          ) : invites.length === 0 ? (
            <div className="text-muted-foreground flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center">
              <MailIcon className="size-6" aria-hidden="true" />
              <p className="text-foreground text-sm font-medium">
                Nenhum convite pendente
              </p>
              <p className="text-xs">
                Use Convidar para adicionar um barbeiro.
              </p>
            </div>
          ) : (
            <>
              <p className="text-muted-foreground mb-3 text-xs">
                {invites.length} de {pendingLimit} convites pendentes.
              </p>
              <ul className="flex flex-col gap-3">
                {invites.map((item) => (
                  <li key={item.id}>
                    <PanelTeamInviteItem
                      invite={item}
                      onCancel={handleCancelInvite}
                    />
                  </li>
                ))}
              </ul>
            </>
          )}
        </TabsContent>
      </Tabs>
      <PanelTeamInviteSheet
        key={`invite-${invite.key}`}
        open={invite.open}
        openerRef={openerRef}
        onOpenChange={(open) => setInvite((current) => ({ ...current, open }))}
        onInvited={(kind) => setTab(kind === "invited" ? "convites" : "ativos")}
      />
      <PanelTeamPhoneDialog
        key={`phone-${dialog.key}`}
        member={selectedMember}
        open={dialog.kind === "phone"}
        openerRef={openerRef}
        fallbackRef={inviteButtonRef}
        onOpenChange={(open) => {
          if (!open) setDialog((current) => ({ ...current, kind: null }))
        }}
      />
      <PanelTeamRemoveDialog
        key={`remove-${removeTarget.key}`}
        target={
          removeTarget.id
            ? {
                id: removeTarget.id,
                label: removeTarget.label,
                invite: removeTarget.invite,
              }
            : null
        }
        open={removeTarget.open}
        openerRef={openerRef}
        fallbackRef={inviteButtonRef}
        onOpenChange={(open) =>
          setRemoveTarget((current) => ({ ...current, open }))
        }
      />
    </div>
  )
}

export default PanelTeamList
