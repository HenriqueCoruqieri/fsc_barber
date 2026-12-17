import { useWatch, type UseFormReturn } from "react-hook-form"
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
import { BOOKING_SLOT_INTERVAL_OPTIONS } from "../_constants/booking"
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
    return `O intervalo define os horários oferecidos e a folga depois de cada serviço. ${NEW_BOOKINGS_NOTE}`
  }
  const spoken = getIntervalSpoken(minutes)
  return `Os horários são oferecidos a cada ${spoken}, e cada atendimento reserva também ${spoken} de folga depois do serviço. ${NEW_BOOKINGS_NOTE}`
}

const PanelBarbershopRulesFields = ({
  form,
  disabled,
}: PanelBarbershopRulesFieldsProps) => {
  const interval = useWatch({
    control: form.control,
    name: "slotIntervalMinutes",
  })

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
              {getIntervalHelp(interval)}
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  )
}

export default PanelBarbershopRulesFields
