import Image from "next/image"
import { ScissorsIcon } from "lucide-react"
import { cn } from "../_lib/utils"

interface ServiceImageProps {
  imageUrl: string | null
  alt: string
  sizes: string
  className?: string
}

const ServiceImage = ({
  imageUrl,
  alt,
  sizes,
  className,
}: ServiceImageProps) => {
  return (
    <div className={cn("bg-muted relative overflow-hidden", className)}>
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={alt}
          fill
          sizes={sizes}
          className="object-cover"
        />
      ) : (
        <div
          className="text-muted-foreground flex size-full items-center justify-center"
          {...(alt
            ? { role: "img", "aria-label": alt }
            : { "aria-hidden": true })}
        >
          <ScissorsIcon className="size-8" aria-hidden="true" />
        </div>
      )}
    </div>
  )
}

export default ServiceImage
