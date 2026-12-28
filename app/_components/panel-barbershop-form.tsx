"use client"

import { useState } from "react"
import { flushSync } from "react-dom"
import { useForm, type FieldErrors, type FieldPath } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { ExternalLinkIcon, Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { formatPhone, normalizePhoneDigits } from "../_helpers/format-phone"
import { updatePanelBarbershopSettings } from "../_actions/update-panel-barbershop-settings"
import { PANEL_BARBERSHOP_MESSAGES } from "../_constants/panel"
import PanelBarbershopDataFields from "./panel-barbershop-data-fields"
import PanelBarbershopHoursFields from "./panel-barbershop-hours-fields"
import PanelBarbershopRulesFields from "./panel-barbershop-rules-fields"
import PanelClosuresList from "./panel-closures-list"
import PanelTabsList from "./panel-tabs-list"
import { Button } from "./ui/button"
import { Form } from "./ui/form"
import { cn } from "../_lib/utils"
import { Tabs, TabsContent } from "./ui/tabs"
import {
  panelBarbershopSettingsSchema,
  type PanelBarbershopFormInput,
} from "../_lib/panel-barbershop-schemas"
import type { PanelBarbershopSettings } from "../_lib/panel-barbershop-settings"
import type { PanelClosureItem } from "../_lib/panel-closure"

const RULES_FIELDS = [
  "slotIntervalMinutes",
  "minBookingLeadMinutes",
  "bookingWindowDays",
  "cancellationDeadlineMinutes",
] as const

type PanelBarbershopTab = "dados" | "horarios" | "regras" | "fechados"

const PANEL_BARBERSHOP_TABS = [
  { value: "dados", label: "Dados" },
  { value: "horarios", label: "Horários" },
  { value: "regras", label: "Regras" },
  { value: "fechados", label: "Fechados" },
]

const DATA_FIELDS = ["imageUrl", "name", "description", "address"] as const

interface PanelBarbershopFormProps {
  settings: PanelBarbershopSettings
  closures: PanelClosureItem[]
}

const PanelBarbershopForm = ({
  settings,
  closures,
}: PanelBarbershopFormProps) => {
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
      slotIntervalMinutes: String(settings.slotIntervalMinutes),
      minBookingLeadMinutes: String(settings.minBookingLeadMinutes),
      bookingWindowDays: String(settings.bookingWindowDays),
      cancellationDeadlineMinutes: String(settings.cancellationDeadlineMinutes),
      openingDays: settings.openingDays.map((day) => ({
        weekday: day.weekday,
        open: day.open,
        opensAt: day.opensAt,
        closesAt: day.closesAt,
      })),
    },
  })

  const isBusy = isPending || form.formState.isSubmitting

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

    if (!target) {
      const rulesField = RULES_FIELDS.find((field) => errors[field])
      if (rulesField) target = { tab: "regras", field: rulesField }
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
          value: formatPhone(normalizePhoneDigits(phone.value)),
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
        aria-busy={isBusy}
        onSubmit={form.handleSubmit(handleValid, showFirstErrorTab)}
        className="mt-4 flex flex-col gap-4"
      >
        <Tabs
          value={tab}
          onValueChange={(value) => setTab(value as PanelBarbershopTab)}
          className="gap-4"
        >
          <PanelTabsList items={PANEL_BARBERSHOP_TABS} />
          <TabsContent
            value="dados"
            forceMount
            className="data-[state=inactive]:hidden"
          >
            <fieldset disabled={isBusy} className="m-0 min-w-0 border-0 p-0">
              <PanelBarbershopDataFields form={form} />
            </fieldset>
          </TabsContent>
          <TabsContent
            value="horarios"
            forceMount
            className="data-[state=inactive]:hidden"
          >
            <fieldset disabled={isBusy} className="m-0 min-w-0 border-0 p-0">
              <PanelBarbershopHoursFields
                form={form}
                days={settings.openingDays}
                disabled={isBusy}
              />
            </fieldset>
          </TabsContent>
          <TabsContent
            value="regras"
            forceMount
            className="data-[state=inactive]:hidden"
          >
            <fieldset disabled={isBusy} className="m-0 min-w-0 border-0 p-0">
              <PanelBarbershopRulesFields form={form} disabled={isBusy} />
            </fieldset>
          </TabsContent>
          <TabsContent value="fechados">
            <PanelClosuresList closures={closures} />
          </TabsContent>
        </Tabs>
        <div className="bg-background/95 sticky bottom-0 z-10 -mx-4 border-t px-4 py-3 backdrop-blur">
          <div
            className={cn(
              "grid gap-2",
              tab === "fechados" ? "grid-cols-1" : "grid-cols-2",
            )}
          >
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
            {tab !== "fechados" && (
              <Button type="submit" className="h-10" disabled={isBusy}>
                {isBusy ? (
                  <>
                    <Loader2Icon className="animate-spin" aria-hidden="true" />
                    Salvando...
                  </>
                ) : (
                  "Salvar alterações"
                )}
              </Button>
            )}
          </div>
        </div>
      </form>
    </Form>
  )
}

export default PanelBarbershopForm
