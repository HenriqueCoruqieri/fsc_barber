"use client"

import { TriangleAlertIcon } from "lucide-react"
import { Card, CardContent } from "./ui/card"
import { focusOnMount } from "../_helpers/focus-on-mount"
import { AUTH_MESSAGES } from "../_constants/auth"

interface InvalidLinkCardProps {
  children?: React.ReactNode
  autoFocusHeading?: boolean
}

const InvalidLinkCard = ({
  children,
  autoFocusHeading,
}: InvalidLinkCardProps) => {
  return (
    <Card>
      <CardContent className="flex flex-col gap-5 p-5">
        <div className="bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-full">
          <TriangleAlertIcon className="size-6" aria-hidden />
        </div>
        <h1
          ref={autoFocusHeading ? focusOnMount : undefined}
          tabIndex={-1}
          className="text-xl font-bold outline-none"
        >
          {AUTH_MESSAGES.INVALID_TOKEN}
        </h1>
        {children}
      </CardContent>
    </Card>
  )
}

export default InvalidLinkCard
