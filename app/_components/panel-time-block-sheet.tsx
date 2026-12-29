"use client"

import { useCallback, useRef, useState, type RefObject } from "react"
import { flushSync } from "react-dom"
import { useRouter } from "next/navigation"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import type { z } from "zod"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import PanelClosureConflicts from "./panel-closure-conflicts"
import PanelTimeBlockDayPicker from "./panel-time-block-day-picker"
import { Button } from "./ui/button"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "./ui/form"
import { Input } from "./ui/input"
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
import { createPanelTimeBlock } from "../_actions/create-panel-time-block"
import {
  MAX_BLOCK_REASON_LENGTH,
  PANEL_TIME_BLOCK_ERROR_CODES,
  PANEL_TIME_BLOCK_MESSAGES,
} from "../_constants/time-blocks"
import formatDuration from "../_helpers/format-duration"
import { getBarbershopWeekday, toMinutes } from "../_lib/booking-schedule"
import { PANEL_BARBERSHOP_TIME_OPTIONS } from "../_lib/panel-barbershop-settings"
import type { PanelTimeBlockBarber } from "../_lib/panel-time-block"
import type { PanelClosureConflict } from "../_lib/panel-closure"
import { panelTimeBlockSchema } from "../_lib/panel-time-block-schemas"

type TimeBlockFormInput = z.input<typeof panelTimeBlockSchema>
type TimeBlockFormOutput = z.output<typeof panelTimeBlockSchema>

interface Conflicts {
  bookings: PanelClosureConflict[]
  bookingsCount: number
  attempt: number
}

const WEEKDAY_NAMES = [
  "domingo",
  "segunda-feira",
  "terça-feira",
  "quarta-feira",
  "quinta-feira",
  "sexta-feira",
  "sábado",
]

const formatDay = (day: string) => {
  const [year, month, dayOfMonth] = day.split("-")
  return `${dayOfMonth}/${month}/${year}`
}

const getConflictsDescription = (count: number) =>
  count === 1
    ? "Há 1 reserva neste horário. Cancele-a na Agenda e tente de novo."
    : `Há ${count} reservas neste horário. Cancele-as na Agenda e tente de novo.`

interface PanelTimeBlockSheetProps {
  open: boolean
  returnFocusRef: RefObject<HTMLElement | null>
  barbers: PanelTimeBlockBarber[]
  defaultBarberId: string | null
  defaultDay: string
  today: string
  onOpenChange: (open: boolean) => void
}

const PanelTimeBlockSheet = ({
  open,
  returnFocusRef,
  barbers,
  defaultBarberId,
  defaultDay,
  today,
  onOpenChange,
}: PanelTimeBlockSheetProps) => {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [conflicts, setConflicts] = useState<Conflicts | null>(null)
  const dayRef = useRef<HTMLFieldSetElement>(null)
  const form = useForm<TimeBlockFormInput, unknown, TimeBlockFormOutput>({
    resolver: zodResolver(panelTimeBlockSchema),
    mode: "onTouched",
    defaultValues: {
      barberId: defaultBarberId ?? "",
      day: defaultDay,
      startTime: "",
      endTime: "",
      reason: "",
    },
  })

  const day = useWatch({ control: form.control, name: "day" })
  const startTime = useWatch({ control: form.control, name: "startTime" })
  const endTime = useWatch({ control: form.control, name: "endTime" })
  const reason = useWatch({ control: form.control, name: "reason" }) ?? ""

  const dayError = form.formState.errors.day?.message
  const hasRange = Boolean(startTime) && Boolean(endTime) && startTime < endTime

  const clearConflicts = () => setConflicts(null)

  const setDay = useCallback(
    (next: string) => {
      form.clearErrors("day")
      form.setValue("day", next, { shouldValidate: form.formState.isSubmitted })
      setConflicts(null)
    },
    [form],
  )

  const onSubmit = async (values: TimeBlockFormOutput) => {
    setIsPending(true)
    try {
      const result = await createPanelTimeBlock(values)
      if (result.ok) {
        toast.success(PANEL_TIME_BLOCK_MESSAGES.CREATED)
        onOpenChange(false)
        router.refresh()
        return
      }
      if (result.code === PANEL_TIME_BLOCK_ERROR_CODES.HAS_BOOKINGS) {
        flushSync(() => {
          setIsPending(false)
          setConflicts((current) => ({
            bookings: result.bookings,
            bookingsCount: result.bookingsCount,
            attempt: (current?.attempt ?? 0) + 1,
          }))
        })
        return
      }
      if (result.code === PANEL_TIME_BLOCK_ERROR_CODES.OUT_OF_RANGE) {
        flushSync(() => setIsPending(false))
        form.setError("day", {
          type: "server",
          message: PANEL_TIME_BLOCK_MESSAGES.OUT_OF_RANGE,
        })
        dayRef.current?.focus()
        return
      }
      if (result.code === PANEL_TIME_BLOCK_ERROR_CODES.BARBER_UNAVAILABLE) {
        flushSync(() => setIsPending(false))
        form.setError(
          "barberId",
          {
            type: "server",
            message: PANEL_TIME_BLOCK_MESSAGES.BARBER_UNAVAILABLE,
          },
          { shouldFocus: true },
        )
        return
      }
      if (
        result.code === PANEL_TIME_BLOCK_ERROR_CODES.OUTSIDE_HOURS ||
        result.code === PANEL_TIME_BLOCK_ERROR_CODES.PAST_TIME ||
        result.code === PANEL_TIME_BLOCK_ERROR_CODES.OVERLAPS
      ) {
        flushSync(() => setIsPending(false))
        form.setError(
          "startTime",
          {
            type: "server",
            message:
              result.code === PANEL_TIME_BLOCK_ERROR_CODES.OUTSIDE_HOURS
                ? result.message
                : PANEL_TIME_BLOCK_MESSAGES[result.code],
          },
          { shouldFocus: true },
        )
        return
      }
      toast.error(PANEL_TIME_BLOCK_MESSAGES[result.code])
    } catch (error) {
      console.error(error)
      toast.error(PANEL_TIME_BLOCK_MESSAGES.UNKNOWN)
    } finally {
      setIsPending(false)
    }
  }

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
          const target = returnFocusRef.current
          if (target?.isConnected) {
            event.preventDefault()
            target.focus()
          }
        }}
        className="mx-auto max-h-[92dvh] w-full max-w-md gap-0 rounded-t-2xl p-0"
      >
        <Form {...form}>
          <form
            noValidate
            aria-busy={isPending}
            onSubmit={(event) => {
              event.stopPropagation()
              void form.handleSubmit(onSubmit)(event)
            }}
            className="flex min-h-0 flex-1 flex-col"
          >
            <SheetHeader className="shrink-0 border-b p-4">
              <SheetTitle className="text-lg font-semibold">
                Bloquear horário
              </SheetTitle>
              <SheetDescription className="text-[13px]">
                Escolha o barbeiro, o dia e o horário. O bloqueio vale na hora,
                para a reserva do cliente e para a Agenda.
              </SheetDescription>
            </SheetHeader>
            <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <fieldset
                disabled={isPending}
                className="m-0 flex min-w-0 flex-col gap-5 border-0 p-4"
              >
                <FormField
                  control={form.control}
                  name="barberId"
                  render={({ field }) => (
                    <FormItem className="gap-2">
                      <FormLabel className="text-sm font-medium">
                        Barbeiro
                      </FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={(value) => {
                          field.onChange(value)
                          clearConflicts()
                        }}
                        name={field.name}
                      >
                        <FormControl>
                          <SelectTrigger
                            className="w-full"
                            ref={field.ref}
                            onBlur={field.onBlur}
                          >
                            <SelectValue placeholder="Selecione o barbeiro" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent position="popper">
                          {barbers.map((barber) => (
                            <SelectItem key={barber.id} value={barber.id}>
                              {barber.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <fieldset
                  ref={dayRef}
                  tabIndex={-1}
                  aria-invalid={Boolean(dayError)}
                  aria-describedby={
                    dayError ? "block-day-error" : "block-day-summary"
                  }
                  className="focus-visible:ring-ring m-0 flex min-w-0 flex-col gap-2 rounded-xl border-0 p-0 focus-visible:ring-2 focus-visible:outline-none"
                >
                  <legend className="p-0 text-sm font-medium">Dia</legend>
                  <PanelTimeBlockDayPicker
                    value={day}
                    today={today}
                    onChange={setDay}
                  />
                  <p
                    id="block-day-summary"
                    aria-live="polite"
                    className="text-muted-foreground text-xs"
                  >
                    {day
                      ? `Dia ${formatDay(day)}, ${WEEKDAY_NAMES[getBarbershopWeekday(day)]}.`
                      : "Escolha o dia."}
                  </p>
                  {dayError && (
                    <p
                      id="block-day-error"
                      role="alert"
                      className="text-destructive text-sm font-medium"
                    >
                      {dayError}
                    </p>
                  )}
                </fieldset>

                <div className="flex flex-col gap-2">
                  <div className="flex items-start gap-2">
                    <FormField
                      control={form.control}
                      name="startTime"
                      render={({ field }) => (
                        <FormItem className="min-w-0 flex-1 gap-2">
                          <FormLabel className="text-sm font-medium">
                            Início
                          </FormLabel>
                          <Select
                            value={field.value}
                            onValueChange={(value) => {
                              field.onChange(value)
                              clearConflicts()
                              if (form.getFieldState("endTime").isTouched) {
                                void form.trigger("endTime")
                              }
                            }}
                            name={field.name}
                          >
                            <FormControl>
                              <SelectTrigger
                                className="w-full"
                                ref={field.ref}
                                onBlur={field.onBlur}
                              >
                                <SelectValue placeholder="Selecione" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent position="popper">
                              {PANEL_BARBERSHOP_TIME_OPTIONS.map((time) => (
                                <SelectItem key={time} value={time}>
                                  {time}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <span
                      className="text-muted-foreground mt-8 text-sm"
                      aria-hidden="true"
                    >
                      até
                    </span>
                    <FormField
                      control={form.control}
                      name="endTime"
                      render={({ field }) => (
                        <FormItem className="min-w-0 flex-1 gap-2">
                          <FormLabel className="text-sm font-medium">
                            Fim
                          </FormLabel>
                          <Select
                            value={field.value}
                            onValueChange={(value) => {
                              field.onChange(value)
                              clearConflicts()
                            }}
                            name={field.name}
                          >
                            <FormControl>
                              <SelectTrigger
                                className="w-full"
                                ref={field.ref}
                                onBlur={field.onBlur}
                              >
                                <SelectValue placeholder="Selecione" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent position="popper">
                              {PANEL_BARBERSHOP_TIME_OPTIONS.map((time) => (
                                <SelectItem key={time} value={time}>
                                  {time}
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
                    aria-live="polite"
                    className="text-muted-foreground text-xs"
                  >
                    {hasRange
                      ? `Das ${startTime} às ${endTime} (${formatDuration(toMinutes(endTime) - toMinutes(startTime))}).`
                      : "Escolha o início e o fim. O fim não conta como bloqueado."}
                  </p>
                </div>

                <FormField
                  control={form.control}
                  name="reason"
                  render={({ field }) => (
                    <FormItem className="gap-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <FormLabel className="text-sm font-medium">
                          Motivo (opcional)
                        </FormLabel>
                        <span
                          className="text-muted-foreground text-xs tabular-nums"
                          aria-hidden="true"
                        >
                          {reason.length}/{MAX_BLOCK_REASON_LENGTH}
                        </span>
                      </div>
                      <FormControl>
                        <Input
                          {...field}
                          value={field.value ?? ""}
                          autoComplete="off"
                          maxLength={MAX_BLOCK_REASON_LENGTH}
                          placeholder="Ex.: Reunião com fornecedor"
                        />
                      </FormControl>
                      <FormDescription className="text-xs leading-relaxed">
                        Só você vê o motivo. O cliente vê o horário apenas como
                        ocupado.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {conflicts && (
                  <PanelClosureConflicts
                    key={conflicts.attempt}
                    bookings={conflicts.bookings}
                    bookingsCount={conflicts.bookingsCount}
                    isSpecialHours={false}
                    title="Não é possível bloquear"
                    description={getConflictsDescription(
                      conflicts.bookingsCount,
                    )}
                  />
                )}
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
                      <Loader2Icon
                        className="animate-spin"
                        aria-hidden="true"
                      />
                      Bloqueando...
                    </>
                  ) : (
                    "Bloquear horário"
                  )}
                </Button>
              </div>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  )
}

export default PanelTimeBlockSheet
