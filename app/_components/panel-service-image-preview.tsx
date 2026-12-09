"use client"

import { useState, type ReactNode } from "react"
import Image from "next/image"
import { ScissorsIcon } from "lucide-react"

export const PANEL_SERVICE_IMAGE_SUPPORT_ID = "service-image-support"

interface PanelServiceImagePreviewProps {
  url: string
  valid: boolean
  title?: string
  supportId?: string
  icon?: ReactNode
}

const PanelServiceImagePreview = ({
  url,
  valid,
  title = "Imagem do serviço",
  supportId = PANEL_SERVICE_IMAGE_SUPPORT_ID,
  icon = <ScissorsIcon className="size-8" aria-hidden="true" />,
}: PanelServiceImagePreviewProps) => {
  const [failed, setFailed] = useState(false)
  const showImage = valid && !failed

  return (
    <div className="bg-muted/50 flex items-center gap-3.5 rounded-xl border border-dashed p-3.5">
      <div className="bg-muted text-muted-foreground relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg">
        {showImage ? (
          <Image
            src={url}
            alt=""
            fill
            sizes="64px"
            className="object-cover"
            onError={() => setFailed(true)}
          />
        ) : (
          icon
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{title}</p>
        {failed ? (
          <p
            id={supportId}
            role="status"
            className="text-destructive mt-0.5 text-xs"
          >
            Não foi possível carregar a imagem
          </p>
        ) : (
          <p id={supportId} className="text-muted-foreground mt-0.5 text-xs">
            Cole o link de uma imagem (utfs.io).
          </p>
        )}
      </div>
    </div>
  )
}

export default PanelServiceImagePreview
