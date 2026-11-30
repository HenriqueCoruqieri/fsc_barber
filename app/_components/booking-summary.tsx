//TODO: Criar componente que exiba o resumo do serviço agendado

import { format } from "date-fns"
import { Card, CardContent } from "./ui/card"
import { Barbershop } from "@prisma/client"
import { ptBR } from "date-fns/locale"
import {
  barbershopDayToLocalDate,
  getBarbershopDay,
  getBarbershopTime,
} from "../_lib/booking-schedule"

interface BookingSummaryProps {
  service: {
    name: string
    price: number
  }
  barbershop: Pick<Barbershop, "name">
  selectedDate: Date
}

const BookingSummary = ({
  service,
  barbershop,
  selectedDate,
}: BookingSummaryProps) => {
  const barbershopDay = barbershopDayToLocalDate(getBarbershopDay(selectedDate))

  return (
    <Card>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">{service.name}</h2>
          <p className="text-sm font-bold">
            {Intl.NumberFormat("pt-BR", {
              style: "currency",
              currency: "BRL",
            }).format(service.price)}
          </p>
        </div>

        <div className="flex items-center justify-between">
          <h2 className="text-sm text-gray-400">Data</h2>
          <p className="text-sm">
            {format(barbershopDay, "d 'de' MMMM", {
              locale: ptBR,
            })}
          </p>
        </div>

        <div className="flex items-center justify-between">
          <h2 className="text-sm text-gray-400">Horário</h2>
          <p className="text-sm">{getBarbershopTime(selectedDate)}</p>
        </div>

        <div className="flex items-center justify-between">
          <h2 className="text-sm text-gray-400">Barbearia</h2>
          <p className="text-sm">{barbershop.name}</p>
        </div>
      </CardContent>
    </Card>
  )
}

export default BookingSummary
