import type { UseFormReturn } from "react-hook-form"
import PanelBarbershopOpeningDay from "./panel-barbershop-opening-day"
import type { PanelBarbershopFormInput } from "../_lib/panel-barbershop-schemas"
import type { PanelBarbershopOpeningDay as PanelBarbershopOpeningDayData } from "../_lib/panel-barbershop-settings"

interface PanelBarbershopHoursFieldsProps {
  form: UseFormReturn<PanelBarbershopFormInput>
  days: PanelBarbershopOpeningDayData[]
  disabled: boolean
}

const PanelBarbershopHoursFields = ({
  form,
  days,
  disabled,
}: PanelBarbershopHoursFieldsProps) => {
  return (
    <div className="bg-card rounded-xl border p-4">
      <h2 className="text-base font-semibold">Horário de funcionamento</h2>
      <p className="text-muted-foreground mt-0.5 text-[13px]">
        Os clientes só reservam dentro deste horário. Dias fechados ficam
        indisponíveis.
      </p>
      <ul>
        {days.map((day, index) => (
          <PanelBarbershopOpeningDay
            key={day.weekday}
            form={form}
            index={index}
            label={day.label}
            weekday={day.weekday}
            disabled={disabled}
          />
        ))}
      </ul>
    </div>
  )
}

export default PanelBarbershopHoursFields
