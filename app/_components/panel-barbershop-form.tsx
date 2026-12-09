"use client"

import { useState } from "react"
import { flushSync } from "react-dom"
import { useForm, type FieldErrors, type FieldPath } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  CalendarOffIcon,
  ClockIcon,
  ExternalLinkIcon,
  Loader2Icon,
} from "lucide-react"
import { toast } from "sonner"
import { updatePanelBarbershopSettings } from "../_actions/update-panel-barbershop-settings"
import { PANEL_BARBERSHOP_MESSAGES } from "../_constants/panel"
import PanelBarbershopDataFields from "./panel-barbershop-data-fields"
import PanelBarbershopHoursFields from "./panel-barbershop-hours-fields"
import PanelBarbershopSoonCard from "./panel-barbershop-soon-card"
import { Button } from "./ui/button"
import { Form } from "./ui/form"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs"
import {
  panelBarbershopSettingsSchema,
  type PanelBarbershopFormInput,
} from "../_lib/panel-barbershop-schemas"
import {
  formatPanelPhone,
  normalizePanelPhoneDigits,
  type PanelBarbershopSettings,
} from "../_lib/panel-barbershop-settings"

type PanelBarbershopTab = "dados" | "horarios" | "regras" | "fechados"

const DATA_FIELDS = ["imageUrl", "name", "description", "address"] as const

interface PanelBarbershopFormProps {
  settings: PanelBarbershopSettings
}

const PanelBarbershopForm = ({ settings }: PanelBarbershopFormProps) => {
  const [tab, setTab] = useState<PanelBarbershopTab>("dados")
  const [isPending, setIsPending] = useState(false)
  const form = useForm<PanelBarbershopFormInput>({
    resolver: zodResolver(panelBarbershopSettingsSchema),
    mode: "onTouched",
    defaultValues: {
      imageUrl: settings.imageUrl,
      name: settings.name,
      description: settings.description,
      address: settings.address,
      phones: settings.phones.map((value) => ({ value })),
      openingDays: settings.openingDays.map((day) => ({
        weekday: day.weekday,
        open: day.open,
        opensAt: day.opensAt,
        closesAt: day.closesAt,
      })),
    },
  })

  const showFirstErrorTab = (errors: FieldErrors<PanelBarbershopFormInput>) => {
    let target: {
      tab: PanelBarbershopTab
      field: FieldPath<PanelBarbershopFormInput>
    } | null = null

    const dataField = DATA_FIELDS.find((field) => errors[field])
    if (dataField) {
      target = { tab: "dados", field: dataField }
    } else if (errors.phones) {
      const phoneIndex = Array.isArray(errors.phones)
        ? errors.phones.findIndex(Boolean)
        : -1
      target = {
        tab: "dados",
        field: `phones.${Math.max(phoneIndex, 0)}.value`,
      }
    } else if (Array.isArray(errors.openingDays)) {
      const dayIndex = errors.openingDays.findIndex(Boolean)
      if (dayIndex >= 0) {
        const dayErrors = errors.openingDays[dayIndex]
        target = {
          tab: "horarios",
          field: dayErrors?.closesAt
            ? `openingDays.${dayIndex}.closesAt`
            : `openingDays.${dayIndex}.opensAt`,
        }
      }
    }

    if (!target) return
    const { tab: targetTab, field } = target
    flushSync(() => setTab(targetTab))
    form.setFocus(field)
  }

  const handleValid = async (values: PanelBarbershopFormInput) => {
    setIsPending(true)
    try {
      const result = await updatePanelBarbershopSettings(values)
      if (!result.ok) {
        toast.error(PANEL_BARBERSHOP_MESSAGES[result.code])
        return
      }
      toast.success(PANEL_BARBERSHOP_MESSAGES.UPDATED)
      form.reset({
        ...values,
        phones: values.phones.map((phone) => ({
          value: formatPanelPhone(normalizePanelPhoneDigits(phone.value)),
        })),
      })
    } catch (error) {
      console.error(error)
      toast.error(PANEL_BARBERSHOP_MESSAGES.UNKNOWN)
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Form {...form}>
      <form
        noValidate
        aria-busy={isPending}
        onSubmit={form.handleSubmit(handleValid, showFirstErrorTab)}
        className="mt-4 flex flex-col gap-4"
      >
        <Tabs
          value={tab}
          onValueChange={(value) => setTab(value as PanelBarbershopTab)}
          className="gap-4"
        >
          <TabsList className="grid h-9 w-full grid-cols-4">
            <TabsTrigger value="dados" className="text-[13px]">
              Dados
            </TabsTrigger>
            <TabsTrigger value="horarios" className="text-[13px]">
              Horários
            </TabsTrigger>
            <TabsTrigger value="regras" className="text-[13px]">
              Regras
            </TabsTrigger>
            <TabsTrigger value="fechados" className="text-[13px]">
              Fechados
            </TabsTrigger>
          </TabsList>
          <TabsContent
            value="dados"
            forceMount
            className="data-[state=inactive]:hidden"
          >
            <fieldset disabled={isPending} className="m-0 min-w-0 border-0 p-0">
              <PanelBarbershopDataFields form={form} />
            </fieldset>
          </TabsContent>
          <TabsContent
            value="horarios"
            forceMount
            className="data-[state=inactive]:hidden"
          >
            <fieldset disabled={isPending} className="m-0 min-w-0 border-0 p-0">
              <PanelBarbershopHoursFields
                form={form}
                days={settings.openingDays}
              />
            </fieldset>
          </TabsContent>
          <TabsContent value="regras">
            <PanelBarbershopSoonCard
              title="Regras de agendamento"
              description="Regras de agendamento chegam em breve."
              icon={
                <ClockIcon
                  className="text-muted-foreground size-8"
                  aria-hidden="true"
                />
              }
            />
          </TabsContent>
          <TabsContent value="fechados">
            <PanelBarbershopSoonCard
              title="Dias fechados"
              description="A configuração de dias fechados chega em breve."
              icon={
                <CalendarOffIcon
                  className="text-muted-foreground size-8"
                  aria-hidden="true"
                />
              }
            />
          </TabsContent>
        </Tabs>
        <div className="bg-background/95 sticky bottom-0 z-10 -mx-4 border-t px-4 py-3 backdrop-blur">
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" asChild className="h-10">
              <a
                href={`/barbershops/${settings.barbershopId}`}
                target="_blank"
                rel="noopener"
              >
                <ExternalLinkIcon aria-hidden="true" />
                Ver como cliente
              </a>
            </Button>
            <Button type="submit" className="h-10" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2Icon className="animate-spin" aria-hidden="true" />
                  Salvando...
                </>
              ) : (
                "Salvar alterações"
              )}
            </Button>
          </div>
        </div>
      </form>
    </Form>
  )
}

export default PanelBarbershopForm
