import { useWatch, type UseFormReturn } from "react-hook-form"
import { FormControl, FormField, FormItem, FormMessage } from "./ui/form"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select"
import { Switch } from "./ui/switch"
import type { PanelBarbershopFormInput } from "../_lib/panel-barbershop-schemas"
import { PANEL_BARBERSHOP_TIME_OPTIONS } from "../_lib/panel-barbershop-settings"

interface PanelBarbershopOpeningDayProps {
  form: UseFormReturn<PanelBarbershopFormInput>
  index: number
  label: string
  weekday: number
  disabled: boolean
}

const PanelBarbershopOpeningDay = ({
  form,
  index,
  label,
  weekday,
  disabled,
}: PanelBarbershopOpeningDayProps) => {
  const open = useWatch({
    control: form.control,
    name: `openingDays.${index}.open`,
  })

  const preposition = weekday === 0 || weekday === 6 ? "no" : "na"

  return (
    <li className="flex flex-col gap-2.5 border-t py-3 first:mt-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{label}</span>
        <FormField
          control={form.control}
          name={`openingDays.${index}.open`}
          render={({ field }) => (
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-[13px]">
                {field.value ? "Aberto" : "Fechado"}
              </span>
              <Switch
                aria-label={`Aberto ${preposition} ${label}`}
                checked={field.value}
                onCheckedChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                disabled={disabled}
              />
            </div>
          )}
        />
      </div>
      {open && (
        <div className="flex items-start gap-2">
          <FormField
            control={form.control}
            name={`openingDays.${index}.opensAt`}
            render={({ field }) => (
              <FormItem className="min-w-0 flex-1">
                <Select
                  value={field.value}
                  onValueChange={(value) => {
                    field.onChange(value)
                    const closesAtPath =
                      `openingDays.${index}.closesAt` as const
                    if (form.getFieldState(closesAtPath).isTouched) {
                      void form.trigger(closesAtPath)
                    }
                  }}
                  name={field.name}
                >
                  <FormControl>
                    <SelectTrigger
                      className="w-full"
                      aria-label={`Abre ${preposition} ${label}`}
                      onBlur={field.onBlur}
                      ref={field.ref}
                      disabled={disabled}
                    >
                      <SelectValue placeholder="Abre" />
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
            className="text-muted-foreground pt-2 text-[13px]"
            aria-hidden="true"
          >
            até
          </span>
          <FormField
            control={form.control}
            name={`openingDays.${index}.closesAt`}
            render={({ field }) => (
              <FormItem className="min-w-0 flex-1">
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  name={field.name}
                >
                  <FormControl>
                    <SelectTrigger
                      className="w-full"
                      aria-label={`Fecha ${preposition} ${label}`}
                      onBlur={field.onBlur}
                      ref={field.ref}
                      disabled={disabled}
                    >
                      <SelectValue placeholder="Fecha" />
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
      )}
    </li>
  )
}

export default PanelBarbershopOpeningDay
