import { cache } from "react"
import { requirePanelMember } from "./get-panel-access"
import { formatPanelDuration } from "../_lib/panel-agenda"
import { formatPanelPrice } from "../_lib/panel-dashboard"
import {
  buildPanelServicesSummary,
  type PanelService,
  type PanelServices,
} from "../_lib/panel-services"

interface MockService {
  id: string
  name: string
  description: string
  imageUrl: string | null
  price: number
  durationMinutes: number
  active: boolean
  futureBookingsCount: number
  nextBookingDay: string | null
}

const MOCK_SERVICES: MockService[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Corte de Cabelo",
    description: "Estilo personalizado com as ferramentas mais modernas.",
    imageUrl: "https://utfs.io/f/c97a2dc9-cf62-468b-a851-bfd2bdde775f-16p.png",
    price: 60,
    durationMinutes: 30,
    active: true,
    futureBookingsCount: 2,
    nextBookingDay: "2026-12-09",
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    name: "Barba",
    description: "Modelagem completa da barba, toalha quente e acabamento.",
    imageUrl: "https://utfs.io/f/45331760-899c-4b4b-910e-e00babb6ed81-16q.png",
    price: 40,
    durationMinutes: 30,
    active: true,
    futureBookingsCount: 0,
    nextBookingDay: null,
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    name: "Pézinho",
    description: "Acabamento na nuca e nas laterais para manter o corte.",
    imageUrl: "https://utfs.io/f/5832df58-cfd7-4b3f-b102-42b7e150ced2-16r.png",
    price: 15,
    durationMinutes: 15,
    active: true,
    futureBookingsCount: 0,
    nextBookingDay: null,
  },
  {
    id: "00000000-0000-4000-8000-000000000004",
    name: "Sobrancelha",
    description: "Design e limpeza das sobrancelhas com navalha.",
    imageUrl: "https://utfs.io/f/7e309eaa-d722-465b-b8b6-76217404a3d3-16s.png",
    price: 20,
    durationMinutes: 15,
    active: true,
    futureBookingsCount: 0,
    nextBookingDay: null,
  },
  {
    id: "00000000-0000-4000-8000-000000000005",
    name: "Hidratação",
    description: "Tratamento capilar para fios mais fortes e com brilho.",
    imageUrl: "https://utfs.io/f/178da6b6-6f9a-424a-be9d-a2feb476eb36-16t.png",
    price: 50,
    durationMinutes: 45,
    active: true,
    futureBookingsCount: 0,
    nextBookingDay: null,
  },
  {
    id: "00000000-0000-4000-8000-000000000006",
    name: "Corte e Barba",
    description: "Combo completo de corte de cabelo e barba com desconto.",
    imageUrl: "https://utfs.io/f/2f9278ba-3975-4026-af46-64af78864494-16u.png",
    price: 90,
    durationMinutes: 60,
    active: true,
    futureBookingsCount: 0,
    nextBookingDay: null,
  },
  {
    id: "00000000-0000-4000-8000-000000000007",
    name: "Relaxamento capilar",
    description: "Alisamento suave para reduzir o volume dos fios.",
    imageUrl: null,
    price: 70,
    durationMinutes: 60,
    active: false,
    futureBookingsCount: 0,
    nextBookingDay: null,
  },
]

export const getPanelServices = cache(async (): Promise<PanelServices> => {
  const access = await requirePanelMember()

  const services: PanelService[] = MOCK_SERVICES.map((service) => ({
    ...service,
    priceLabel: formatPanelPrice(service.price),
    priceInput: service.price.toFixed(2).replace(".", ","),
    durationLabel: formatPanelDuration(service.durationMinutes),
  }))

  return {
    canManage: access.role === "OWNER",
    summaryLabel: buildPanelServicesSummary(services),
    services,
  }
})
