import Link from "next/link"
import { requirePanelMember } from "../_data/get-panel-access"
import { getSession } from "../_data/get-session"
import { PANEL_ROLE_LABELS } from "../_constants/panel"
import { Badge } from "../_components/ui/badge"
import { Button } from "../_components/ui/button"
import { Card, CardContent } from "../_components/ui/card"
import PanelSignOutButton from "../_components/panel-sign-out-button"

const PanelPage = async () => {
  const access = await requirePanelMember()
  const session = await getSession()
  const firstName = session?.user?.name?.trim().split(/\s+/)[0]

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 p-5">
      <h1 className="text-xl font-bold">
        {firstName ? `Olá, ${firstName}!` : "Olá!"}
      </h1>

      <Card>
        <CardContent className="flex items-center justify-between gap-3">
          <p className="min-w-0 truncate font-bold">{access.barbershopName}</p>
          <Badge>{PANEL_ROLE_LABELS[access.role]}</Badge>
        </CardContent>
      </Card>

      <p className="text-muted-foreground text-sm">Painel em construção</p>

      <div className="flex flex-col gap-3">
        <Button asChild className="w-full">
          <Link href="/barbershops">Ver app do cliente</Link>
        </Button>
        <PanelSignOutButton />
      </div>
    </main>
  )
}

export default PanelPage
