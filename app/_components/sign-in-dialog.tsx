"use client"

import { useState } from "react"
import Image from "next/image"
import { signIn } from "next-auth/react"
import { Button } from "./ui/button"
import { DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog"
import { Separator } from "./ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs"
import SignInForm from "./sign-in-form"
import SignUpForm from "./sign-up-form"
import { AUTH_TOKEN_PATHS } from "../_constants/auth"

type AuthTab = "sign-in" | "sign-up"

interface SignInDialogProps {
  onSuccess?: () => void
  onNavigate?: () => void
}

const TAB_TEXTS: Record<AuthTab, { title: string; description: string }> = {
  "sign-in": {
    title: "Faça seu login na plataforma",
    description: "Entre com seu e-mail e senha ou use sua conta Google",
  },
  "sign-up": {
    title: "Crie sua conta",
    description: "Cadastre-se com e-mail e senha ou use sua conta Google",
  },
}

const SignInDialog = ({ onSuccess, onNavigate }: SignInDialogProps) => {
  const [tab, setTab] = useState<AuthTab>("sign-in")

  const handleLoginWithGoogleClick = () => {
    const { pathname } = window.location
    const next = AUTH_TOKEN_PATHS.includes(pathname) ? "/" : pathname
    return signIn("google", {
      callbackUrl: `/post-login?next=${encodeURIComponent(next)}`,
    })
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{TAB_TEXTS[tab].title}</DialogTitle>
        <DialogDescription>{TAB_TEXTS[tab].description}</DialogDescription>
      </DialogHeader>

      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as AuthTab)}
        className="w-full gap-4"
      >
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="sign-in" className="h-9">
            Entrar
          </TabsTrigger>
          <TabsTrigger value="sign-up" className="h-9">
            Cadastrar
          </TabsTrigger>
        </TabsList>

        <TabsContent value="sign-in">
          <SignInForm onSuccess={onSuccess} onNavigate={onNavigate} />
        </TabsContent>
        <TabsContent value="sign-up">
          <SignUpForm
            onSuccess={onSuccess}
            onGoToSignIn={() => setTab("sign-in")}
          />
        </TabsContent>
      </Tabs>

      <div className="flex items-center gap-3">
        <Separator decorative className="flex-1" />
        <span className="text-muted-foreground text-xs uppercase">ou</span>
        <Separator decorative className="flex-1" />
      </div>

      <Button
        onClick={handleLoginWithGoogleClick}
        className="h-10 w-full font-bold"
      >
        <Image alt="" src="/google.svg" width={18} height={18} />
        Continuar com Google
      </Button>
    </>
  )
}

export default SignInDialog
