import { memo, useCallback, useRef, useState, type RefObject } from "react"
import { flushSync } from "react-dom"
import { useRouter } from "next/navigation"
import { useForm, useWatch, type Resolver } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import PanelClosureConflicts from "./panel-closure-conflicts"
import { Button } from "./ui/button"
import { Calendar } from "./ui/calendar"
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
import { createPanelClosure } from "../_actions/create-panel-closure"
import {
  MAX_CLOSURE_DAYS,
  MAX_CLOSURE_DAYS_AHEAD,
  MAX_CLOSURE_TITLE_LENGTH,
  PANEL_CLOSURE_ERROR_CODES,
  PANEL_CLOSURE_MESSAGES,
} from "../_constants/closures"
import {
  addBarbershopDays,
  barbershopDayToLocalDate,
  getBarbershopNow,
  getBarbershopWeekday,
} from "../_lib/booking-schedule"
import { cn } from "../_lib/utils"
import type { PanelClosureConflict } from "../_lib/panel-closure"
import {
  PANEL_CLOSURE_VALIDATION_MESSAGES,
  panelClosureSchema,
} from "../_lib/panel-closure-schemas"
import { PANEL_BARBERSHOP_TIME_OPTIONS } from "../_lib/panel-barbershop-settings"

type ClosureKind = "FULL" | "PARTIAL"

interface ClosureFormValues {
  kind: ClosureKind
  title: string
  startDay: string
  endDay: string
  opensAt: string
  closesAt: string
}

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

const DAY_MS = 24 * 60 * 60 * 1000

const toDayString = (date: Date) => format(date, "yyyy-MM-dd")

const formatDay = (day: string, withYear: boolean) => {
  const [year, month, dayOfMonth] = day.split("-")
  return withYear ? `${dayOfMonth}/${month}/${year}` : `${dayOfMonth}/${month}`
}

const countDays = (startDay: string, endDay: string) =>
  Math.round(
    (barbershopDayToLocalDate(endDay).getTime() -
      barbershopDayToLocalDate(startDay).getTime()) /
      DAY_MS,
  ) + 1

interface PanelClosureDaysPickerProps {
  isSpecial: boolean
  startDay: string
  endDay: string
  onChange: (startDay: string, endDay: string) => void
}

const PanelClosureDaysPicker = memo(
  ({ isSpecial, startDay, endDay, onChange }: PanelClosureDaysPickerProps) => {
    const today = getBarbershopNow().day
    const todayDate = barbershopDayToLocalDate(today)
    const limitDate = barbershopDayToLocalDate(
      addBarbershopDays(today, MAX_CLOSURE_DAYS_AHEAD),
    )
    const disabled = [{ before: todayDate }, { after: limitDate }]
    const classNames = {
      month: "gap-3",
      month_grid: "block w-full [&>tbody]:block [&>thead]:block",
      day: "aspect-auto h-10",
      day_button: "aspect-auto h-10",
    }

    if (isSpecial) {
      return (
        <Calendar
          variant="booking"
          mode="single"
          locale={ptBR}
          className="p-0 [--cell-size:2.25rem] sm:[--cell-size:2.5rem]"
          classNames={classNames}
          today={todayDate}
          selected={startDay ? barbershopDayToLocalDate(startDay) : undefined}
          onSelect={(date) => {
            const day = date ? toDayString(date) : ""
            onChange(day, day)
          }}
          disabled={disabled}
          endMonth={limitDate}
        />
      )
    }

    return (
      <Calendar
        variant="booking"
        mode="range"
        locale={ptBR}
        className="p-0 [--cell-size:2.25rem] sm:[--cell-size:2.5rem]"
        classNames={classNames}
        today={todayDate}
        selected={
          startDay
            ? {
                from: barbershopDayToLocalDate(startDay),
                to:
                  endDay && endDay !== startDay
                    ? barbershopDayToLocalDate(endDay)
                    : undefined,
              }
            : undefined
        }
        onSelect={(range) => {
          if (!range?.from) {
            onChange("", "")
            return
          }
          const from = toDayString(range.from)
          onChange(from, range.to ? toDayString(range.to) : from)
        }}
        disabled={disabled}
        endMonth={limitDate}
      />
    )
  },
)

PanelClosureDaysPicker.displayName = "PanelClosureDaysPicker"

interface PanelClosureSheetProps {
  open: boolean
  returnFocusRef: RefObject<HTMLElement | null>
  onOpenChange: (open: boolean) => void
}

const PanelClosureSheet = ({
  open,
  returnFocusRef,
  onOpenChange,
}: PanelClosureSheetProps) => {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [conflicts, setConflicts] = useState<Conflicts | null>(null)
  const daysRef = useRef<HTMLFieldSetElement>(null)
  const form = useForm<ClosureFormValues>({
    resolver: zodResolver(panelClosureSchema) as Resolver<ClosureFormValues>,
    mode: "onTouched",
    defaultValues: {
      kind: "FULL",
      title: "",
      startDay: "",
      endDay: "",
      opensAt: "",
      closesAt: "",
    },
  })

  const kind = useWatch({ control: form.control, name: "kind" })
  const title = useWatch({ control: form.control, name: "title" })
  const startDay = useWatch({ control: form.control, name: "startDay" })
  const endDay = useWatch({ control: form.control, name: "endDay" })
  const isSpecial = kind === "PARTIAL"

  const daysError =
    form.formState.errors.startDay?.message ??
    form.formState.errors.endDay?.message
  const hasPeriod = Boolean(startDay) && Boolean(endDay)
  const periodDays = hasPeriod ? countDays(startDay, endDay) : 0
  const periodTooLong = !isSpecial && periodDays > MAX_CLOSURE_DAYS

  const clearConflicts = () => setConflicts(null)

  const handleKindChange = (next: ClosureKind) => {
    if (next === kind) return
    form.setValue("kind", next)
    form.setValue("startDay", "")
    form.setValue("endDay", "")
    form.setValue("opensAt", "")
    form.setValue("closesAt", "")
    form.clearErrors()
    clearConflicts()
  }

  const setDays = useCallback(
    (start: string, end: string) => {
      const options = { shouldValidate: form.formState.isSubmitted }
      form.clearErrors(["startDay", "endDay"])
      form.setValue("startDay", start, options)
      form.setValue("endDay", end, options)
      setConflicts(null)
    },
    [form],
  )

  const onSubmit = async (values: ClosureFormValues) => {
    setIsPending(true)
    try {
      const result = await createPanelClosure(values)
      if (result.ok) {
        toast.success(PANEL_CLOSURE_MESSAGES.CREATED)
        onOpenChange(false)
        router.refresh()
        return
      }
      if (result.code === PANEL_CLOSURE_ERROR_CODES.HAS_BOOKINGS) {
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
      if (
        result.code === PANEL_CLOSURE_ERROR_CODES.OVERLAPS ||
        result.code === PANEL_CLOSURE_ERROR_CODES.OUT_OF_RANGE ||
        result.code === PANEL_CLOSURE_ERROR_CODES.DAY_ALREADY_CLOSED
      ) {
        flushSync(() => setIsPending(false))
        form.setError("startDay", {
          type: "server",
          message: PANEL_CLOSURE_MESSAGES[result.code],
        })
        daysRef.current?.focus()
        return
      }
      if (result.code === PANEL_CLOSURE_ERROR_CODES.NOT_REDUCING) {
        flushSync(() => setIsPending(false))
        form.setError(
          "opensAt",
          {
            type: "server",
            message: PANEL_CLOSURE_MESSAGES.NOT_REDUCING,
          },
          { shouldFocus: true },
        )
        return
      }
      toast.error(PANEL_CLOSURE_MESSAGES[result.code])
    } catch (error) {
      console.error(error)
      toast.error(PANEL_CLOSURE_MESSAGES.UNKNOWN)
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
                Adicionar fechamento
              </SheetTitle>
              <SheetDescription className="text-[13px]">
                Escolha os dias e o tipo. O fechamento vale na hora, para a
                reserva do cliente e para a Agenda.
              </SheetDescription>
            </SheetHeader>
            <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <fieldset
                disabled={isPending}
                className="m-0 flex min-w-0 flex-col gap-5 border-0 p-4"
              >
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem className="gap-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <FormLabel className="text-sm font-medium">
                          Título
                        </FormLabel>
                        <span
                          className="text-muted-foreground text-xs tabular-nums"
                          aria-hidden="true"
                        >
                          {title.length}/{MAX_CLOSURE_TITLE_LENGTH}
                        </span>
                      </div>
                      <FormControl>
                        <Input
                          {...field}
                          autoComplete="off"
                          maxLength={MAX_CLOSURE_TITLE_LENGTH}
                          placeholder="Ex.: Natal"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex flex-col gap-2">
                  <span id="closure-kind-label" className="text-sm font-medium">
                    Tipo de fechamento
                  </span>
                  <div
                    role="group"
                    aria-labelledby="closure-kind-label"
                    className="grid grid-cols-2 gap-2"
                  >
                    <Button
                      type="button"
                      variant={isSpecial ? "outline" : "default"}
                      aria-pressed={!isSpecial}
                      className="h-auto min-h-10 whitespace-normal"
                      onClick={() => handleKindChange("FULL")}
                    >
                      Dia inteiro ou período
                    </Button>
                    <Button
                      type="button"
                      variant={isSpecial ? "default" : "outline"}
                      aria-pressed={isSpecial}
                      className="h-auto min-h-10 whitespace-normal"
                      onClick={() => handleKindChange("PARTIAL")}
                    >
                      Horário especial (um dia)
                    </Button>
                  </div>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    {isSpecial
                      ? "A barbearia abre naquele dia, mas em horário reduzido. O horário especial precisa ser menor que o horário normal do dia."
                      : "A barbearia fica fechada nos dias escolhidos."}
                  </p>
                </div>

                <fieldset
                  ref={daysRef}
                  tabIndex={-1}
                  aria-invalid={Boolean(daysError)}
                  aria-describedby={
                    daysError ? "closure-days-error" : "closure-days-summary"
                  }
                  className="focus-visible:ring-ring m-0 flex min-w-0 flex-col gap-2 rounded-xl border-0 p-0 focus-visible:ring-2 focus-visible:outline-none"
                >
                  <legend className="p-0 text-sm font-medium">
                    {isSpecial ? "Dia" : "Dias fechados"}
                  </legend>
                  <PanelClosureDaysPicker
                    isSpecial={isSpecial}
                    startDay={startDay}
                    endDay={endDay}
                    onChange={setDays}
                  />
                  <p
                    id="closure-days-summary"
                    aria-live="polite"
                    className={cn(
                      "text-xs",
                      periodTooLong
                        ? "text-destructive"
                        : "text-muted-foreground",
                    )}
                  >
                    {periodTooLong
                      ? PANEL_CLOSURE_VALIDATION_MESSAGES.PERIOD_MAX
                      : !hasPeriod
                        ? isSpecial
                          ? "Escolha o dia."
                          : "Toque no primeiro e no último dia. Para um dia só, toque nele uma vez."
                        : isSpecial
                          ? `Dia ${formatDay(startDay, true)}, ${WEEKDAY_NAMES[getBarbershopWeekday(startDay)]}.`
                          : periodDays === 1
                            ? `Dia ${formatDay(startDay, true)}.`
                            : `De ${formatDay(startDay, false)} a ${formatDay(endDay, true)} (${periodDays} dias).`}
                  </p>
                  {daysError && (
                    <p
                      id="closure-days-error"
                      role="alert"
                      className="text-destructive text-sm font-medium"
                    >
                      {daysError}
                    </p>
                  )}
                </fieldset>

                {isSpecial && (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-start gap-2">
                      <FormField
                        control={form.control}
                        name="opensAt"
                        render={({ field }) => (
                          <FormItem className="min-w-0 flex-1 gap-2">
                            <FormLabel className="text-sm font-medium">
                              Abre às
                            </FormLabel>
                            <Select
                              value={field.value}
                              onValueChange={(value) => {
                                field.onChange(value)
                                clearConflicts()
                                if (form.getFieldState("closesAt").isTouched) {
                                  void form.trigger("closesAt")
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
                        name="closesAt"
                        render={({ field }) => (
                          <FormItem className="min-w-0 flex-1 gap-2">
                            <FormLabel className="text-sm font-medium">
                              Fecha às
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
                    <FormDescription className="text-xs leading-relaxed">
                      Informe o horário completo do dia, de abertura e de
                      fechamento. Ele só pode ser menor que o horário normal.
                    </FormDescription>
                  </div>
                )}

                {conflicts && (
                  <PanelClosureConflicts
                    key={conflicts.attempt}
                    bookings={conflicts.bookings}
                    bookingsCount={conflicts.bookingsCount}
                    isSpecialHours={isSpecial}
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
                      Adicionando...
                    </>
                  ) : (
                    "Adicionar fechamento"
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

export default PanelClosureSheet
