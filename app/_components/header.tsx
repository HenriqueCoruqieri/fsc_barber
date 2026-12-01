"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import MenuSheet from "./menu-sheet"
import { Card, CardContent } from "./ui/card"

const Header = () => {
  const pathname = usePathname()

  return (
    <Card className="overflow-visible">
      <CardContent className="flex flex-row items-center justify-between gap-3 p-5">
        <Link href="/" className="min-w-0 shrink">
          <Image alt="FSC Barber" src="/logo.png" height={18} width={120} />
        </Link>

        <MenuSheet key={pathname} className="shrink-0" />
      </CardContent>
    </Card>
  )
}

export default Header
