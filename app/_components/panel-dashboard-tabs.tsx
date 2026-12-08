"use client"

import { CalendarCheckIcon, ScissorsIcon } from "lucide-react"
import { Badge } from "./ui/badge"
import { Button } from "./ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs"
import PanelServiceRanking from "./panel-service-ranking"
import PanelUpcomingBookingItem from "./panel-upcoming-booking-item"
import PanelWeekChart from "./panel-week-chart"
import type { PanelDashboard } from "../_lib/panel-dashboard"

interface PanelDashboardTabsProps {
  upcoming: PanelDashboard["upcoming"]
  week: PanelDashboard["week"]
  serviceRanking: PanelDashboard["serviceRanking"]
}

const sectionTitleClass =
  "text-muted-foreground mb-3 text-xs font-bold tracking-wider uppercase"

const emptyClass =
  "text-muted-foreground flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center"

const PanelDashboardTabs = ({
  upcoming,
  week,
  serviceRanking,
}: PanelDashboardTabsProps) => {
  return (
    <Tabs defaultValue="agendamentos" className="mt-2 gap-3">
      <TabsList className="w-full group-data-horizontal/tabs:h-10">
        <TabsTrigger value="agendamentos" className="px-1 text-[13px]">
          <span className="truncate">Agendamentos</span>
        </TabsTrigger>
        <TabsTrigger value="semana" className="px-1 text-[13px]">
          <span className="truncate">Semana</span>
        </TabsTrigger>
        <TabsTrigger value="servicos" className="px-1 text-[13px]">
          <span className="truncate">Serviços</span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="agendamentos" tabIndex={-1}>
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
            className="scrollbar-none focus-visible:outline-ring max-h-[calc(var(--item-h)*3.5+var(--item-gap)*3)] overflow-y-auto overscroll-contain rounded-xl px-px outline-offset-2 [--item-gap:0.75rem] [--item-h:6rem] focus-visible:outline-2"
          >
            <ul className="flex flex-col gap-(--item-gap)">
              {upcoming.map((booking) => (
                <li key={booking.id} className="h-(--item-h) shrink-0">
                  <PanelUpcomingBookingItem booking={booking} />
                </li>
              ))}
            </ul>
          </div>
        )}
        <Button
          variant="outline"
          aria-disabled="true"
          className="pointer-events-none mt-3 w-full opacity-60"
        >
          Ver agenda completa
          <Badge variant="outline" className="text-[10px]">
            Em breve
          </Badge>
        </Button>
      </TabsContent>

      <TabsContent value="semana">
        <h2 className={sectionTitleClass}>Esta semana</h2>
        <PanelWeekChart week={week} />
      </TabsContent>

      <TabsContent value="servicos" tabIndex={-1}>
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
