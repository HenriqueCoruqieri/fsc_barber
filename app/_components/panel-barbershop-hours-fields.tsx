import type { UseFormReturn } from "react-hook-form"
import PanelBarbershopOpeningDay from "./panel-barbershop-opening-day"
import type { PanelBarbershopFormInput } from "../_lib/panel-barbershop-schemas"
import { PANEL_BARBERSHOP_WEEKDAYS } from "../_lib/panel-barbershop-settings"

interface PanelBarbershopHoursFieldsProps {
  form: UseFormReturn<PanelBarbershopFormInput>
}

const PanelBarbershopHoursFields = ({
  form,
}: PanelBarbershopHoursFieldsProps) => {
  const labels = new Map<number, string>(
    PANEL_BARBERSHOP_WEEKDAYS.map((day) => [day.weekday, day.label]),
  )

  return (
    <div className="bg-card rounded-xl border p-4">
      <h2 className="text-base font-semibold">Horário de funcionamento</h2>
      <p className="text-muted-foreground mt-0.5 text-[13px]">
        Exibido no painel; em breve aplicado às reservas
      </p>
      <ul>
        {form.getValues("openingDays").map((day, index) => (
          <PanelBarbershopOpeningDay
            key={day.weekday}
            form={form}
            index={index}
            label={labels.get(day.weekday) ?? ""}
          />
        ))}
      </ul>
    </div>
  )
}

export default PanelBarbershopHoursFields
