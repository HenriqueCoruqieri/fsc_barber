"use client"

import { useState } from "react"
import { ScissorsIcon, SearchIcon } from "lucide-react"
import { Input } from "./ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs"
import PanelServiceItem from "./panel-service-item"
import {
  countPanelServicesByTab,
  filterPanelServices,
  selectPanelServicesByTab,
  isPanelServicesTab,
  type PanelService,
  type PanelServicesTab,
} from "../_lib/panel-services"

interface PanelServicesListProps {
  services: PanelService[]
  canManage: boolean
}

const PanelServicesList = ({ services, canManage }: PanelServicesListProps) => {
  const [search, setSearch] = useState("")
  const [tab, setTab] = useState<PanelServicesTab>("todos")

  const searched = filterPanelServices(services, search)
  const counts = countPanelServicesByTab(searched)
  const visible = selectPanelServicesByTab(searched, tab)

  const emptyMessage =
    services.length === 0
      ? "Nenhum serviço cadastrado"
      : "Nenhum serviço encontrado"
  const foundMessage = `${visible.length} ${visible.length === 1 ? "serviço encontrado" : "serviços encontrados"}`

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <SearchIcon
          className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
          aria-hidden="true"
        />
        <Input
          type="search"
          aria-label="Buscar serviço"
          placeholder="Buscar serviço"
          autoComplete="off"
          className="pl-9"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <Tabs
        value={tab}
        onValueChange={(value) => {
          if (isPanelServicesTab(value)) setTab(value)
        }}
        className="gap-4"
      >
        <TabsList className="w-full group-data-horizontal/tabs:h-10">
          <TabsTrigger value="todos" className="px-1 text-[13px]">
            <span className="truncate">Todos ({counts.todos})</span>
          </TabsTrigger>
          <TabsTrigger value="ativos" className="px-1 text-[13px]">
            <span className="truncate">Ativos ({counts.ativos})</span>
          </TabsTrigger>
          <TabsTrigger value="inativos" className="px-1 text-[13px]">
            <span className="truncate">Inativos ({counts.inativos})</span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value={tab} tabIndex={-1} className="mt-0">
          <p className="sr-only" aria-live="polite">
            {visible.length === 0 ? emptyMessage : foundMessage}
          </p>
          {visible.length === 0 ? (
            <div className="text-muted-foreground flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center">
              <ScissorsIcon className="size-6" aria-hidden="true" />
              <p className="text-foreground text-sm font-medium">
                {emptyMessage}
              </p>
            </div>
          ) : (
            <>
              <ul className="flex flex-col gap-3">
                {visible.map((service) => (
                  <li key={service.id}>
                    <PanelServiceItem service={service} canManage={canManage} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default PanelServicesList
