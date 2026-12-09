"use client"

import { useState } from "react"
import Image from "next/image"
import { ScissorsIcon } from "lucide-react"

export const PANEL_SERVICE_IMAGE_SUPPORT_ID = "service-image-support"

interface PanelServiceImagePreviewProps {
  url: string
  valid: boolean
}

const PanelServiceImagePreview = ({
  url,
  valid,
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
          <ScissorsIcon className="size-8" aria-hidden="true" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">Imagem do serviço</p>
        {failed ? (
          <p
            id={PANEL_SERVICE_IMAGE_SUPPORT_ID}
            role="status"
            className="text-destructive mt-0.5 text-xs"
          >
            Não foi possível carregar a imagem
          </p>
        ) : (
          <p
            id={PANEL_SERVICE_IMAGE_SUPPORT_ID}
            className="text-muted-foreground mt-0.5 text-xs"
          >
            Cole o link de uma imagem (utfs.io).
          </p>
        )}
      </div>
    </div>
  )
}

export default PanelServiceImagePreview
