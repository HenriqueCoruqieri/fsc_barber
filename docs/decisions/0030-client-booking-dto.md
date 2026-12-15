# 0030 — DTO `ClientBooking` mapeado no servidor e `app/_data` sem `"use server"`

- Status: aceita
- Data: 2026-12-15

## Contexto

As páginas de cliente (`/bookings`, home) passavam ao `BookingItem` (componente cliente) o objeto do Prisma com `JSON.parse(JSON.stringify(...))`, para converter o `Decimal` do preço, perdendo a tipagem. Além disso, `get-confirmed-bookings.ts` tinha `"use server"`, o que expõe cada função exportada como endpoint chamável do cliente, sem que fosse uma action (issue #13).

## Decisão

- **Contrato `ClientBooking`** em `app/_lib/client-booking.ts`: `id`, `date` (`Date`, serializável pelo React), `barberName`, `service` (`name`, `imageUrl`, `price` como `number`) e `barbershop` (`name`, `address`, `imageUrl`, `phones`). `clientBookingInclude` define o que a consulta lê (só `barber.name` e o serviço com a barbearia) e `toClientBooking` faz o mapeamento no servidor (`price.toNumber()`), no mesmo estilo de `PanelDashboard` (ADR 0022).
- **`getConfirmedBookings` e `getConcludedBookings`** devolvem `ClientBooking[]`; o `BookingItem` recebe esse tipo. O round-trip `JSON.parse(JSON.stringify(...))` foi removido.
- **Arquivos de `app/_data/` não levam `"use server"`**: são leituras chamadas por Server Components, não actions. `"use server"` fica só em `app/_actions/`.
- Os helpers de `app/_lib/booking-schedule.ts` que recebem um instante (`getBarbershopDay`, `getBarbershopTime`) passam a aceitar só `Date`, já que não há mais data serializada como string.

## Consequências

- O cliente recebe só os campos usados (sem e-mail, telefone ou senha de usuário, nem colunas extras do serviço).
- Novo campo na tela exige ajustar `ClientBooking`, `clientBookingInclude` e `toClientBooking`.
