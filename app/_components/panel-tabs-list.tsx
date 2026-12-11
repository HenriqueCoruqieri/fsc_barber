"use client"

import { TabsList, TabsTrigger } from "./ui/tabs"
import { cn } from "../_lib/utils"

interface PanelTabsListItem {
  value: string
  label: string
}

interface PanelTabsListProps {
  items: PanelTabsListItem[]
  className?: string
}

const PanelTabsList = ({ items, className }: PanelTabsListProps) => {
  return (
    <TabsList
      className={cn("w-full group-data-horizontal/tabs:h-9", className)}
    >
      {items.map((item) => (
        <TabsTrigger
          key={item.value}
          value={item.value}
          className="data-active:bg-primary data-active:text-primary-foreground dark:data-active:bg-primary dark:data-active:text-primary-foreground min-w-0 px-1 text-[13px] dark:data-active:border-transparent"
        >
          <span className="truncate">{item.label}</span>
        </TabsTrigger>
      ))}
    </TabsList>
  )
}

export default PanelTabsList
