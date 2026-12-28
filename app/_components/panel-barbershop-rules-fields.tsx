import type { UseFormReturn } from "react-hook-form"
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "./ui/form"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select"
import {
  BOOKING_LEAD_OPTIONS_MINUTES,
  BOOKING_SLOT_INTERVAL_OPTIONS,
  BOOKING_WINDOW_OPTIONS_DAYS,
  CANCELLATION_DEADLINE_OPTIONS_MINUTES,
} from "../_constants/booking"
import {
  getBarbershopNow,
  getBookingWindowLastDay,
} from "../_lib/booking-schedule"
import type { PanelBarbershopFormInput } from "../_lib/panel-barbershop-schemas"

interface PanelBarbershopRulesFieldsProps {
  form: UseFormReturn<PanelBarbershopFormInput>
  disabled: boolean
}

const getIntervalLabel = (minutes: number) =>
  minutes === 60 ? "1 h" : `${minutes} min`

const getIntervalSpoken = (minutes: number) =>
  minutes === 60 ? "1 hora" : `${minutes} minutos`

const NEW_BOOKINGS_NOTE =
  "A mudança vale só para reservas novas; as já feitas não são alteradas."

const getIntervalHelp = (value: string) => {
  const minutes = BOOKING_SLOT_INTERVAL_OPTIONS.find(
    (option) => String(option) === value,
  )
  if (!minutes) {
    return `O intervalo define os horários oferecidos na agenda. ${NEW_BOOKINGS_NOTE}`
  }
  const spoken = getIntervalSpoken(minutes)
  return `Os horários são oferecidos a cada ${spoken}. Cada atendimento ocupa o barbeiro só pela duração do serviço. ${NEW_BOOKINGS_NOTE}`
}

const SPOKEN_DURATIONS: Record<number, string> = {
  30: "30 minutos",
  60: "1 hora",
  120: "2 horas",
  240: "4 horas",
  720: "12 horas",
  1440: "24 horas",
}

const getWindowLabel = (days: number) => `${days} dias`

const getLeadLabel = (minutes: number) =>
  minutes === 0 ? "Sem antecedência" : SPOKEN_DURATIONS[minutes]

const getDeadlineLabel = (minutes: number) =>
  minutes === 0
    ? "A qualquer momento antes do horário"
    : `${SPOKEN_DURATIONS[minutes]} antes`

const getLeadHelp = (value: string) => {
  const minutes = BOOKING_LEAD_OPTIONS_MINUTES.find(
    (option) => String(option) === value,
  )
  if (minutes === undefined) {
    return `Define com quanta antecedência o cliente precisa reservar. Não é um lembrete. ${NEW_BOOKINGS_NOTE}`
  }
  if (minutes === 0) {
    return `O cliente pode reservar qualquer horário livre que ainda não começou. ${NEW_BOOKINGS_NOTE}`
  }
  return `O cliente só vê horários que começam pelo menos ${SPOKEN_DURATIONS[minutes]} depois do momento da reserva. Não é um lembrete: nenhum aviso é enviado ao cliente. ${NEW_BOOKINGS_NOTE}`
}

const getWindowHelp = (value: string) => {
  const days = BOOKING_WINDOW_OPTIONS_DAYS.find(
    (option) => String(option) === value,
  )
  if (!days) {
    return `Define até quantos dias à frente o cliente consegue reservar. ${NEW_BOOKINGS_NOTE}`
  }
  const [, month, day] = getBookingWindowLastDay(
    getBarbershopNow().day,
    days,
  ).split("-")
  return `Com ${days} dias, o cliente reserva de hoje até ${day}/${month} (hoje conta como o 1º dia). ${NEW_BOOKINGS_NOTE}`
}

const PANEL_COMMON_CANCEL_NOTE = "Pelo painel, você continua podendo cancelar."

const getDeadlineHelp = (value: string) => {
  const minutes = CANCELLATION_DEADLINE_OPTIONS_MINUTES.find(
    (option) => String(option) === value,
  )
  if (minutes === undefined) {
    return `Define até quando o cliente pode cancelar pelo app. ${PANEL_COMMON_CANCEL_NOTE}`
  }
  if (minutes === 0) {
    return `O cliente pode cancelar até o horário da reserva. ${PANEL_COMMON_CANCEL_NOTE}`
  }
  return `O cliente pode cancelar até ${SPOKEN_DURATIONS[minutes]} antes do horário da reserva. Depois disso, ele não consegue cancelar pelo app e precisa falar com a barbearia. ${PANEL_COMMON_CANCEL_NOTE} A mudança vale também para as reservas já feitas.`
}

const PanelBarbershopRulesFields = ({
  form,
  disabled,
}: PanelBarbershopRulesFieldsProps) => {
  return (
    <div className="bg-card rounded-xl border p-4">
      <h2 className="text-base font-semibold">Regras de agendamento</h2>
      <p className="text-muted-foreground mt-0.5 text-[13px]">
        Valem para todos os barbeiros
      </p>
      <FormField
        control={form.control}
        name="slotIntervalMinutes"
        render={({ field }) => (
          <FormItem className="mt-4 gap-2">
            <FormLabel className="text-sm font-medium">
              Intervalo entre horários
            </FormLabel>
            <Select
              value={field.value}
              onValueChange={field.onChange}
              name={field.name}
            >
              <FormControl>
                <SelectTrigger
                  className="w-full"
                  ref={field.ref}
                  onBlur={field.onBlur}
                  disabled={disabled}
                >
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
              </FormControl>
              <SelectContent position="popper">
                {BOOKING_SLOT_INTERVAL_OPTIONS.map((minutes) => (
                  <SelectItem key={minutes} value={String(minutes)}>
                    {getIntervalLabel(minutes)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormDescription className="text-xs leading-relaxed">
              {getIntervalHelp(field.value)}
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="minBookingLeadMinutes"
        render={({ field }) => (
          <FormItem className="mt-4 gap-2">
            <FormLabel className="text-sm font-medium">
              Antecedência mínima para reservar
            </FormLabel>
            <Select
              value={field.value}
              onValueChange={field.onChange}
              name={field.name}
            >
              <FormControl>
                <SelectTrigger
                  className="w-full"
                  ref={field.ref}
                  onBlur={field.onBlur}
                  disabled={disabled}
                >
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
              </FormControl>
              <SelectContent position="popper">
                {BOOKING_LEAD_OPTIONS_MINUTES.map((option) => (
                  <SelectItem key={option} value={String(option)}>
                    {getLeadLabel(option)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormDescription className="text-xs leading-relaxed">
              {getLeadHelp(field.value)}
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="bookingWindowDays"
        render={({ field }) => (
          <FormItem className="mt-4 gap-2">
            <FormLabel className="text-sm font-medium">
              Até quantos dias à frente o cliente pode reservar
            </FormLabel>
            <Select
              value={field.value}
              onValueChange={field.onChange}
              name={field.name}
            >
              <FormControl>
                <SelectTrigger
                  className="w-full"
                  ref={field.ref}
                  onBlur={field.onBlur}
                  disabled={disabled}
                >
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
              </FormControl>
              <SelectContent position="popper">
                {BOOKING_WINDOW_OPTIONS_DAYS.map((option) => (
                  <SelectItem key={option} value={String(option)}>
                    {getWindowLabel(option)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormDescription className="text-xs leading-relaxed">
              {getWindowHelp(field.value)}
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="cancellationDeadlineMinutes"
        render={({ field }) => (
          <FormItem className="mt-5 gap-2 border-t pt-4">
            <FormLabel className="text-sm font-medium">
              Cliente pode cancelar até
            </FormLabel>
            <Select
              value={field.value}
              onValueChange={field.onChange}
              name={field.name}
            >
              <FormControl>
                <SelectTrigger
                  className="w-full"
                  ref={field.ref}
                  onBlur={field.onBlur}
                  disabled={disabled}
                >
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
              </FormControl>
              <SelectContent position="popper">
                {CANCELLATION_DEADLINE_OPTIONS_MINUTES.map((option) => (
                  <SelectItem key={option} value={String(option)}>
                    {getDeadlineLabel(option)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormDescription className="text-xs leading-relaxed">
              {getDeadlineHelp(field.value)}
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  )
}

export default PanelBarbershopRulesFields
