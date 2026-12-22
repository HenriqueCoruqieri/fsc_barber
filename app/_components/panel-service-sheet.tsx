"use client"

import { useRef, useState, type RefObject } from "react"
import { flushSync } from "react-dom"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { InfoIcon, Loader2Icon } from "lucide-react"
import DescribedFormControl from "./described-form-control"
import PanelServiceBarbersField from "./panel-service-barbers-field"
import PanelImagePreview, {
  PANEL_IMAGE_SUPPORT_ID,
} from "./panel-image-preview"
import { Alert, AlertDescription, AlertTitle } from "./ui/alert"
import { Button } from "./ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "./ui/form"
import { Input } from "./ui/input"
import { Label } from "./ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "./ui/sheet"
import { Switch } from "./ui/switch"
import { Textarea } from "./ui/textarea"
import { createPanelService } from "../_actions/create-panel-service"
import { updatePanelService } from "../_actions/update-panel-service"
import {
  PANEL_SERVICE_ERROR_CODES,
  PANEL_SERVICE_MESSAGES,
  formatPanelServiceBarberBlockMessage,
  formatPanelServiceFutureBookingsMessage,
} from "../_constants/panel"
import { isAllowedImageUrl } from "../_lib/image-url"
import {
  PANEL_SERVICE_DEFAULT_DURATION,
  PANEL_SERVICE_DURATION_OPTIONS,
  panelServiceSchema,
  type PanelServiceFormInput,
} from "../_lib/panel-service-schemas"
import {
  formatPanelServiceBlockMessage,
  type PanelService,
  type PanelServiceTeamMember,
} from "../_lib/panel-services"

interface PanelServiceFormProps {
  service: PanelService | null
  team: PanelServiceTeamMember[]
  isPending: boolean
  onPendingChange: (pending: boolean) => void
  onClose: () => void
}

const PanelServiceForm = ({
  service,
  team,
  isPending,
  onPendingChange,
  onClose,
}: PanelServiceFormProps) => {
  const router = useRouter()
  const [serverBlockCount, setServerBlockCount] = useState<number | null>(null)
  const [barberBlock, setBarberBlock] = useState<string | null>(null)
  const barbersRef = useRef<HTMLFieldSetElement>(null)
  const form = useForm<PanelServiceFormInput>({
    resolver: zodResolver(panelServiceSchema),
    mode: "onTouched",
    defaultValues: service
      ? {
          name: service.name,
          description: service.description,
          price: service.priceInput,
          durationMinutes: String(service.durationMinutes),
          imageUrl: service.imageUrl ?? "",
          active: service.active,
          memberIds: service.memberIds,
        }
      : {
          name: "",
          description: "",
          price: "",
          durationMinutes: PANEL_SERVICE_DEFAULT_DURATION,
          imageUrl: "",
          active: true,
          memberIds: team.map((member) => member.id),
        },
  })

  const imageUrl = useWatch({ control: form.control, name: "imageUrl" }).trim()
  const isActive = useWatch({ control: form.control, name: "active" })
  const futureBookingsCount =
    serverBlockCount ?? service?.futureBookingsCount ?? 0
  const isBlocked = Boolean(service?.active) && futureBookingsCount > 0

  const onSubmit = async (values: PanelServiceFormInput) => {
    onPendingChange(true)
    try {
      const result = service
        ? await updatePanelService(service.id, values)
        : await createPanelService(values)
      if (result.ok) {
        toast.success(
          service
            ? PANEL_SERVICE_MESSAGES.UPDATED
            : PANEL_SERVICE_MESSAGES.CREATED,
        )
        onClose()
        return
      }
      if (result.code === PANEL_SERVICE_ERROR_CODES.DUPLICATE_NAME) {
        flushSync(() => onPendingChange(false))
        form.setError(
          "name",
          { type: "server", message: PANEL_SERVICE_MESSAGES.DUPLICATE_NAME },
          { shouldFocus: true },
        )
        return
      }
      if (result.code === PANEL_SERVICE_ERROR_CODES.HAS_FUTURE_BOOKINGS) {
        const count = result.futureBookingsCount ?? 0
        toast.error(formatPanelServiceFutureBookingsMessage(count))
        form.setValue("active", true)
        setServerBlockCount(count)
        router.refresh()
        return
      }
      if (
        result.code === PANEL_SERVICE_ERROR_CODES.BARBER_HAS_FUTURE_BOOKINGS
      ) {
        flushSync(() => {
          onPendingChange(false)
          setBarberBlock(
            result.barberName && result.futureBookingsCount
              ? formatPanelServiceBarberBlockMessage(
                  result.barberName,
                  result.futureBookingsCount,
                )
              : PANEL_SERVICE_MESSAGES.BARBER_HAS_FUTURE_BOOKINGS,
          )
        })
        barbersRef.current?.focus()
        return
      }
      if (result.code === PANEL_SERVICE_ERROR_CODES.NOT_FOUND) {
        toast.error(PANEL_SERVICE_MESSAGES.NOT_FOUND)
        onClose()
        router.refresh()
        return
      }
      toast.error(PANEL_SERVICE_MESSAGES[result.code])
    } catch (error) {
      console.error(error)
      toast.error(PANEL_SERVICE_MESSAGES.UNKNOWN)
    } finally {
      onPendingChange(false)
    }
  }

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(onSubmit)}
        aria-busy={isPending}
        className="flex min-h-0 flex-1 flex-col"
      >
        <SheetHeader className="shrink-0 border-b p-4">
          <SheetTitle className="text-lg font-semibold">
            {service ? "Editar serviço" : "Novo serviço"}
          </SheetTitle>
          <SheetDescription className="text-[13px]">
            Alterações aparecem para o cliente na hora
          </SheetDescription>
        </SheetHeader>
        <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <fieldset
            disabled={isPending}
            className="m-0 flex min-w-0 flex-col gap-5 border-0 p-4"
          >
            <div className="flex flex-col gap-3">
              <PanelImagePreview
                key={imageUrl}
                url={imageUrl}
                valid={imageUrl.length <= 500 && isAllowedImageUrl(imageUrl)}
              />
              <FormField
                control={form.control}
                name="imageUrl"
                render={({ field }) => (
                  <FormItem className="gap-2">
                    <FormLabel className="text-sm font-medium">
                      URL da imagem (opcional)
                    </FormLabel>
                    <DescribedFormControl hintId={PANEL_IMAGE_SUPPORT_ID}>
                      <Input
                        {...field}
                        type="text"
                        inputMode="url"
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        placeholder="https://utfs.io/f/..."
                      />
                    </DescribedFormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="gap-2">
                  <FormLabel className="text-sm font-medium">Nome</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      autoComplete="off"
                      placeholder="Ex.: Corte de cabelo"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem className="gap-2">
                  <FormLabel className="text-sm font-medium">
                    Descrição
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      rows={3}
                      className="min-h-20 resize-none"
                      placeholder="Descreva o serviço em poucas palavras"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 items-start gap-3">
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem className="min-w-0 gap-2">
                    <FormLabel className="text-sm font-medium">
                      Preço (R$)
                    </FormLabel>
                    <div className="relative">
                      <span
                        className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm"
                        aria-hidden="true"
                      >
                        R$
                      </span>
                      <FormControl>
                        <Input
                          {...field}
                          inputMode="decimal"
                          autoComplete="off"
                          placeholder="0,00"
                          className="pl-9 tabular-nums"
                        />
                      </FormControl>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="durationMinutes"
                render={({ field }) => (
                  <FormItem className="min-w-0 gap-2">
                    <FormLabel className="text-sm font-medium">
                      Duração
                    </FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      name={field.name}
                    >
                      <DescribedFormControl hintId="service-duration-hint">
                        <SelectTrigger
                          className="w-full"
                          onBlur={field.onBlur}
                          ref={field.ref}
                        >
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                      </DescribedFormControl>
                      <SelectContent position="popper">
                        {PANEL_SERVICE_DURATION_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <p
              id="service-duration-hint"
              className="text-muted-foreground -mt-2 text-xs leading-relaxed"
            >
              A duração aparece na agenda do painel; em breve definirá os
              horários ocupados.
            </p>
            <FormField
              control={form.control}
              name="memberIds"
              render={({ field, fieldState }) => (
                <PanelServiceBarbersField
                  ref={(node) => {
                    barbersRef.current = node
                    field.ref(node)
                  }}
                  team={team}
                  value={field.value}
                  onChange={(ids) => {
                    setBarberBlock(null)
                    field.onChange(ids)
                  }}
                  active={isActive}
                  disabled={isPending}
                  errorMessage={fieldState.error?.message}
                  blockMessage={barberBlock ?? undefined}
                />
              )}
            />
            <FormField
              control={form.control}
              name="active"
              render={({ field }) => (
                <div className="flex flex-col gap-3">
                  <div className="bg-muted flex items-center gap-3 rounded-xl p-3.5">
                    <div className="min-w-0 flex-1">
                      <Label
                        htmlFor="service-active"
                        className="text-sm font-medium"
                      >
                        Serviço ativo
                      </Label>
                      <p
                        id="service-active-help"
                        className="text-muted-foreground mt-0.5 text-xs"
                      >
                        Quando desativado, some do app do cliente
                      </p>
                    </div>
                    <Switch
                      id="service-active"
                      checked={field.value}
                      onCheckedChange={(checked) => {
                        field.onChange(checked)
                        if (form.getFieldState("memberIds").error) {
                          void form.trigger("memberIds")
                        }
                      }}
                      disabled={isBlocked}
                      aria-describedby={
                        isBlocked
                          ? "service-block-alert"
                          : "service-active-help"
                      }
                      className="shrink-0"
                    />
                  </div>
                  {isBlocked && (
                    <Alert
                      role="status"
                      id="service-block-alert"
                      className="flex-col"
                    >
                      <InfoIcon aria-hidden="true" />
                      <AlertTitle>Desativação bloqueada</AlertTitle>
                      <AlertDescription>
                        {formatPanelServiceBlockMessage(futureBookingsCount)}
                        <Link
                          href={
                            service?.nextBookingDay
                              ? `/panel/agenda?day=${service.nextBookingDay}`
                              : "/panel/agenda"
                          }
                          className="outline-ring mt-1.5 block rounded-sm font-medium focus-visible:outline-2"
                        >
                          Ver na Agenda
                        </Link>
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}
            />
          </fieldset>
        </div>
        <SheetFooter className="mt-0 shrink-0 border-t p-4">
          <div className="grid grid-cols-2 gap-2">
            <SheetClose asChild>
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                className="h-10"
              >
                Cancelar
              </Button>
            </SheetClose>
            <Button type="submit" disabled={isPending} className="h-10">
              {isPending ? (
                <>
                  <Loader2Icon className="animate-spin" aria-hidden="true" />
                  Salvando...
                </>
              ) : (
                "Salvar"
              )}
            </Button>
          </div>
        </SheetFooter>
      </form>
    </Form>
  )
}

interface PanelServiceSheetProps {
  service: PanelService | null
  team: PanelServiceTeamMember[]
  open: boolean
  openerRef: RefObject<HTMLElement | null>
  onOpenChange: (open: boolean) => void
}

const PanelServiceSheet = ({
  service,
  team,
  open,
  openerRef,
  onOpenChange,
}: PanelServiceSheetProps) => {
  const [isPending, setIsPending] = useState(false)

  const handleOpenChange = (next: boolean) => {
    if (isPending) return
    onOpenChange(next)
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        onCloseAutoFocus={(event) => {
          const opener = openerRef.current
          if (opener?.isConnected) {
            event.preventDefault()
            opener.focus()
          }
        }}
        className="mx-auto max-h-[92dvh] w-full max-w-md gap-0 rounded-t-2xl p-0"
      >
        <PanelServiceForm
          service={service}
          team={team}
          isPending={isPending}
          onPendingChange={setIsPending}
          onClose={() => onOpenChange(false)}
        />
      </SheetContent>
    </Sheet>
  )
}

export default PanelServiceSheet
