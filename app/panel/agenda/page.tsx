import PanelAgendaDayList from "../../_components/panel-agenda-day-list"
import PanelAgendaHeader from "../../_components/panel-agenda-header"
import { requirePanelMember } from "../../_data/get-panel-access"
import { getPanelAgenda } from "../../_data/get-panel-agenda"

interface PanelAgendaPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

const PanelAgendaPage = async ({ searchParams }: PanelAgendaPageProps) => {
  await requirePanelMember()
  const { day, barber } = await searchParams
  const agenda = await getPanelAgenda(
    Array.isArray(day) ? day[0] : day,
    Array.isArray(barber) ? barber[0] : barber,
  )

  return (
    <div className="flex h-[calc(100dvh-var(--panel-header-height))] flex-col overflow-hidden">
      <PanelAgendaHeader agenda={agenda} />
      <PanelAgendaDayList agenda={agenda} />
    </div>
  )
}

export default PanelAgendaPage
