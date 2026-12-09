import { Badge } from "./ui/badge"
import { Button } from "./ui/button"
import { Card } from "./ui/card"
import ServiceImage from "./service-image"
import { cn } from "../_lib/utils"
import type { PanelService } from "../_lib/panel-services"

interface PanelServiceItemProps {
  service: PanelService
  canManage: boolean
  onEdit: (id: string, opener: HTMLElement) => void
}

const PanelServiceItem = ({
  service,
  canManage,
  onEdit,
}: PanelServiceItemProps) => {
  const dimmed = !service.active && "opacity-60"

  return (
    <Card className="flex-row gap-3 p-3">
      <ServiceImage
        imageUrl={service.imageUrl}
        alt=""
        sizes="88px"
        className={cn("size-22 shrink-0 rounded-lg", dimmed)}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <h2 className={cn("min-w-0 truncate text-sm font-semibold", dimmed)}>
            {service.name}
          </h2>
          <Badge
            variant={service.active ? "default" : "secondary"}
            className="shrink-0"
          >
            {service.active ? "Ativo" : "Inativo"}
          </Badge>
        </div>
        <p
          className={cn(
            "text-muted-foreground line-clamp-2 text-[13px] leading-snug",
            dimmed,
          )}
        >
          {service.description}
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <span className="min-w-0">
            <span className="text-primary text-sm font-bold tabular-nums">
              {service.priceLabel}
            </span>
            <span className="text-muted-foreground text-xs font-normal">
              {" "}
              · {service.durationLabel}
            </span>
          </span>
          {canManage && (
            <Button
              variant="outline"
              size="sm"
              onClick={(event) => onEdit(service.id, event.currentTarget)}
              className="shrink-0"
              aria-label={`Editar ${service.name}`}
            >
              Editar
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}

export default PanelServiceItem
