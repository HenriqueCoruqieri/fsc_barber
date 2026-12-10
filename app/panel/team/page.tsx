import PanelTeamList from "../../_components/panel-team-list"
import { requireOwner } from "../../_data/get-panel-access"
import { getPanelTeam } from "../../_data/get-panel-team"

const PanelTeamPage = async () => {
  await requireOwner()
  const { members, invites, pendingLimit } = await getPanelTeam()

  return (
    <div className="px-4 pt-5 pb-8">
      <PanelTeamList
        members={members}
        invites={invites}
        pendingLimit={pendingLimit}
      />
    </div>
  )
}

export default PanelTeamPage
