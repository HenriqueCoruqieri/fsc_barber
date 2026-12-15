"use client"

import Link from "next/link"
import { CalendarCheckIcon, ScissorsIcon } from "lucide-react"
import { Button } from "./ui/button"
import { Tabs, TabsContent } from "./ui/tabs"
import PanelTabsList from "./panel-tabs-list"
import PanelServiceRanking from "./panel-service-ranking"
import PanelUpcomingBookingItem from "./panel-upcoming-booking-item"
import PanelWeekChart from "./panel-week-chart"
import type { PanelDashboard } from "../_lib/panel-dashboard"

const PANEL_DASHBOARD_TABS = [
  { value: "agendamentos", label: "Agendamentos" },
  { value: "semana", label: "Semana" },
  { value: "servicos", label: "Serviços" },
]

interface PanelDashboardTabsProps {
  upcoming: PanelDashboard["upcoming"]
  week: PanelDashboard["week"]
  serviceRanking: PanelDashboard["serviceRanking"]
}

const sectionTitleClass =
  "text-muted-foreground mb-3 shrink-0 text-xs font-bold tracking-wider uppercase"

const tabContentClass = "flex min-h-0 flex-col data-[state=inactive]:hidden"

const emptyClass =
  "text-muted-foreground flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center"

const PanelDashboardTabs = ({
  upcoming,
  week,
  serviceRanking,
}: PanelDashboardTabsProps) => {
  return (
    <Tabs defaultValue="agendamentos" className="mt-2 min-h-64 flex-1 gap-3">
      <PanelTabsList items={PANEL_DASHBOARD_TABS} />

      <TabsContent
        value="agendamentos"
        tabIndex={-1}
        className={tabContentClass}
      >
        <h2 className={sectionTitleClass}>Próximos agendamentos</h2>
        {upcoming.length === 0 ? (
          <div className={emptyClass}>
            <CalendarCheckIcon className="size-6" aria-hidden="true" />
            <p className="text-foreground text-sm font-medium">
              Nenhum agendamento pendente hoje
            </p>
          </div>
        ) : (
          <div
            role="region"
            aria-label="Próximos agendamentos de hoje"
            tabIndex={0}
            className="scrollbar-none focus-visible:outline-ring min-h-32 flex-1 overflow-y-auto overscroll-contain rounded-xl px-px py-px outline-offset-2 focus-visible:outline-2"
          >
            <ul className="flex flex-col gap-3">
              {upcoming.map((booking) => (
                <li key={booking.id} className="shrink-0">
                  <PanelUpcomingBookingItem booking={booking} />
                </li>
              ))}
            </ul>
          </div>
        )}
        <Button asChild variant="outline" className="mt-3 w-full shrink-0">
          <Link href="/panel/agenda">Ver agenda completa</Link>
        </Button>
      </TabsContent>

      <TabsContent value="semana" className={tabContentClass}>
        <h2 className={sectionTitleClass}>Esta semana</h2>
        <PanelWeekChart week={week} />
      </TabsContent>

      <TabsContent value="servicos" tabIndex={-1} className={tabContentClass}>
        <h2 className={sectionTitleClass}>Mais agendados · Este mês</h2>
        {serviceRanking.length === 0 ? (
          <div className={emptyClass}>
            <ScissorsIcon className="size-6" aria-hidden="true" />
            <p className="text-foreground text-sm font-medium">
              Nenhum serviço cadastrado
            </p>
          </div>
        ) : (
          <PanelServiceRanking ranking={serviceRanking} />
        )}
      </TabsContent>
    </Tabs>
  )
}

export default PanelDashboardTabs
