import { requireOwner } from "../../_data/get-panel-access"
import { getPanelTeam } from "../../_data/get-panel-team"

const PanelTeamPage = async () => {
  await requireOwner()
  const { members, invites } = await getPanelTeam()

  return (
    <div className="px-4 pt-5 pb-8">
      <h1 className="text-xl font-bold">Barbeiros</h1>
      <ul className="mt-4 flex flex-col gap-2">
        {members.map((member) => (
          <li key={member.id} className="bg-card rounded-xl border p-3">
            <p className="text-sm font-semibold">
              {member.name} · {member.roleLabel}
            </p>
            <p className="text-muted-foreground text-xs">{member.phoneLabel}</p>
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground mt-3 text-xs">
        Convites pendentes: {invites.length}
      </p>
    </div>
  )
}

export default PanelTeamPage
