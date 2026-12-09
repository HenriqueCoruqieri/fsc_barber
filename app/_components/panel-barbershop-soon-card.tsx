import type { ReactNode } from "react"
import { Badge } from "./ui/badge"

interface PanelBarbershopSoonCardProps {
  title: string
  description: string
  icon: ReactNode
}

const PanelBarbershopSoonCard = ({
  title,
  description,
  icon,
}: PanelBarbershopSoonCardProps) => {
  return (
    <div className="bg-card flex flex-col items-center gap-2 rounded-xl border p-6 text-center">
      {icon}
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="text-muted-foreground text-sm">{description}</p>
      <Badge variant="secondary">Em breve</Badge>
    </div>
  )
}

export default PanelBarbershopSoonCard
