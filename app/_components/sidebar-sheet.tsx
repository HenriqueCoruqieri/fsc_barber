"use client"

import Image from "next/image"
import { Button } from "./ui/button"
import {
  CalendarIcon,
  HomeIcon,
  LayoutDashboardIcon,
  LogInIcon,
  LogOutIcon,
} from "lucide-react"
import { SheetClose, SheetContent, SheetHeader, SheetTitle } from "./ui/sheet"
import { quickSearchOptions } from "../_constants/search"
import { PANEL_HOME_PATH } from "../_constants/panel"
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar"
import Link from "next/link"
import { Dialog, DialogContent } from "./ui/dialog"
import { signOut, useSession } from "next-auth/react"
import SignInDialog from "./sign-in-dialog"
import { useState } from "react"

interface SidebarSheetProps {
  onClose: () => void
}

const SidebarSheet = ({ onClose }: SidebarSheetProps) => {
  const { data } = useSession()
  const [signInDialogIsOpen, setSignInDialogIsOpen] = useState(false)

  const handleLogoutClick = () => signOut()
  const handleLoginClick = () => setSignInDialogIsOpen(true)

  return (
    <>
      <SheetContent className="overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-left">Menu</SheetTitle>
        </SheetHeader>

        <div className="flex items-center justify-between gap-3 border-b border-solid p-5">
          {data?.user ? (
            <div className="flex min-w-0 items-center gap-2">
              <Avatar size="lg">
                <AvatarImage src={data.user.image ?? undefined} />
                <AvatarFallback className="font-bold" aria-hidden="true">
                  {(data.user.name ?? data.user.email ?? "?")
                    .trim()
                    .charAt(0)
                    .toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate font-bold">{data.user.name}</p>
                <p className="text-muted-foreground truncate text-sm">
                  {data.user.email}
                </p>
              </div>
            </div>
          ) : (
            <>
              <h2 className="text-lg font-bold">Olá Faça seu login</h2>
              <Button size="icon" onClick={handleLoginClick}>
                <LogInIcon />
              </Button>
            </>
          )}
        </div>

        <div className="flex flex-col gap-4 border-b border-solid p-4">
          <SheetClose asChild>
            <Button className="justify-start" variant="ghost" asChild>
              <Link href="/">
                <HomeIcon />
                Inicio
              </Link>
            </Button>
          </SheetClose>

          {data?.user ? (
            <SheetClose asChild>
              <Button className="justify-start" variant="ghost" asChild>
                <Link href="/bookings">
                  <CalendarIcon />
                  Agendamentos
                </Link>
              </Button>
            </SheetClose>
          ) : (
            <Button
              className="justify-start"
              variant="ghost"
              onClick={handleLoginClick}
            >
              <CalendarIcon />
              Agendamentos
            </Button>
          )}

          {data?.user?.panelRole && (
            <SheetClose asChild>
              <Button className="justify-start" variant="ghost" asChild>
                <Link href={PANEL_HOME_PATH}>
                  <LayoutDashboardIcon />
                  Painel
                </Link>
              </Button>
            </SheetClose>
          )}
        </div>

        <div className="flex flex-col gap-4 border-b border-solid p-4">
          {quickSearchOptions.map((option) => (
            <SheetClose key={option.title} asChild>
              <Button className="justify-start gap-2" variant="ghost" asChild>
                <Link href={`/barbershops?service=${option.title}`}>
                  <Image
                    alt={option.title}
                    src={option.imageUrl}
                    height={18}
                    width={18}
                  />
                  {option.title}
                </Link>
              </Button>
            </SheetClose>
          ))}
        </div>

        {data?.user && (
          <div className="flex flex-col gap-4 border-b border-solid p-4">
            <Button
              onClick={handleLogoutClick}
              variant="ghost"
              className="justify-start gap-2"
            >
              <LogOutIcon />
              Sair
            </Button>
          </div>
        )}
      </SheetContent>

      <Dialog
        open={signInDialogIsOpen}
        onOpenChange={(open) => setSignInDialogIsOpen(open)}
      >
        <DialogContent className="max-h-[90dvh] w-[90%] overflow-y-auto">
          <SignInDialog
            onSuccess={() => {
              setSignInDialogIsOpen(false)
              onClose()
            }}
            onNavigate={() => {
              setSignInDialogIsOpen(false)
              onClose()
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  )
}

export default SidebarSheet
