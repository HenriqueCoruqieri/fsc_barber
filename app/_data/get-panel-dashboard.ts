import { cache } from "react"
import { requirePanelMember } from "./get-panel-access"
import { getSession } from "./get-session"
import { PANEL_ROLE_LABELS } from "../_constants/panel"
import type { PanelDashboard } from "../_lib/panel-dashboard"

export const getPanelDashboard = cache(async (): Promise<PanelDashboard> => {
  const access = await requirePanelMember()
  const session = await getSession()
  const firstName = session?.user?.name?.trim().split(/\s+/)[0] || null

  return {
    header: {
      firstName,
      roleLabel: PANEL_ROLE_LABELS[access.role],
      todayLabel: "Terça-feira, 08 de dezembro",
    },
    status: {
      isOpen: true,
      hoursLabel: "08:00 – 18:00",
      nextFreeTime: "10:30",
    },
    metrics: [
      {
        id: "today",
        label: "Agendamentos hoje",
        value: "6",
        hint: "5 restantes",
      },
      {
        id: "next",
        label: "Próximo agendamento",
        value: "10:00",
        hint: "Hoje · Corte de Cabelo",
      },
      {
        id: "week",
        label: "Próximos 7 dias",
        value: "24",
        hint: "a partir de agora",
      },
      {
        id: "services",
        label: "Serviços ativos",
        value: "6",
        hint: "no catálogo",
      },
    ],
    upcoming: [
      {
        id: "u1",
        time: "09:30",
        serviceName: "Barba",
        clientName: "Pedro Santos",
        clientInitials: "PS",
        status: "IN_PROGRESS",
        price: 35,
      },
      {
        id: "u2",
        time: "10:00",
        serviceName: "Corte de Cabelo",
        clientName: "Maria Fernanda de Albuquerque Lima",
        clientInitials: "ML",
        status: "CONFIRMED",
        price: 45,
      },
      {
        id: "u3",
        time: "11:00",
        serviceName: "Corte + Barba + Sobrancelha",
        clientName: "João Almeida",
        clientInitials: "JA",
        status: "CONFIRMED",
        price: 120,
      },
      {
        id: "u4",
        time: "14:00",
        serviceName: "Hidratação",
        clientName: "Carlos Mendes",
        clientInitials: "CM",
        status: "CONFIRMED",
        price: 70,
      },
      {
        id: "u5",
        time: "15:30",
        serviceName: "Sobrancelha",
        clientName: "Cliente",
        clientInitials: "C",
        status: "CONFIRMED",
        price: 35,
      },
      {
        id: "u6",
        time: "17:00",
        serviceName: "Corte de Cabelo",
        clientName: "Rafael Costa",
        clientInitials: "RC",
        status: "CONFIRMED",
        price: 45,
      },
    ],
    week: {
      days: [
        { day: "Segunda", label: "Seg", count: 12, isToday: false },
        { day: "Terça", label: "Ter", count: 9, isToday: true },
        { day: "Quarta", label: "Qua", count: 14, isToday: false },
        { day: "Quinta", label: "Qui", count: 11, isToday: false },
        { day: "Sexta", label: "Sex", count: 18, isToday: false },
        { day: "Sábado", label: "Sáb", count: 20, isToday: false },
        { day: "Domingo", label: "Dom", count: 0, isToday: false },
      ],
      total: 84,
    },
    serviceRanking: [
      { serviceId: "s1", name: "Corte de Cabelo", count: 48 },
      { serviceId: "s2", name: "Barba", count: 31 },
      { serviceId: "s3", name: "Corte + Barba + Sobrancelha", count: 22 },
      { serviceId: "s4", name: "Hidratação", count: 14 },
      { serviceId: "s5", name: "Sobrancelha", count: 6 },
      { serviceId: "s6", name: "Pézinho", count: 0 },
    ],
  }
})
