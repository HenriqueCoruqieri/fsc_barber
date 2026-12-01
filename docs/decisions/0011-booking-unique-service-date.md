# 0011 — Unicidade de reserva por serviço e horário via índice único (provisória)

- Status: substituída por [0016](0016-booking-unique-per-barbershop.md) (a unicidade passou de serviço para barbearia)
- Data: 2026-11-30

## Contexto

Duas pessoas podiam reservar o mesmo serviço no mesmo horário: a checagem de disponibilidade (RN-DI-04) é só na tela e o `createBooking` não impedia a duplicidade (issue #1). O banco continha reservas duplicadas de um usuário de desenvolvimento.

## Decisão

- `@@unique([serviceId, date])` em `Booking` (`prisma/schema.prisma:96`). O banco garante o first-come, first-served: o primeiro a confirmar fica com o horário e o segundo recebe violação de unicidade (`P2002`).
- A unicidade é por serviço, igual à disponibilidade atual (RN-DI-04 e RN-DI-06).
- Migration `20261130120000_add_booking_service_date_unique`: apaga as duplicadas antes de criar o índice `Booking_serviceId_date_key`, mantendo a de `createdAt` mais antiga de cada grupo (desempate por `id`). Foram apagadas 4 linhas (2 grupos, todos de um usuário de desenvolvimento; total de 36 para 32).
- Reservas canceladas não conflitam: o cancelamento é `deleteMany` físico (RN-CA-06), então a linha deixa de ocupar o índice.
- Contrato do `createBooking`: `{ error; code } | { success: true }`, sem lançar erro (em produção o Next oculta a mensagem de erros lançados por server actions). O conflito retorna `code: "SLOT_TAKEN"` e a UI decide o comportamento só pelo `code`, então trocar o índice no futuro não muda o contrato.
- Ponto central de detecção: `isSlotTakenError` em `app/_lib/booking-errors.ts` (`P2002`, conferindo `meta.target`); o `P2003` da FK de `serviceId` vira `SERVICE_NOT_FOUND` em `isServiceNotFoundError`. Ficam fora do arquivo `"use server"`.
- A grade (08:00-18:00, a cada 30 min) e o fuso `America/Sao_Paulo` ficam em constantes (`app/_constants/booking.ts`) e são aplicados pelo servidor via `Intl` (`app/_lib/booking-schedule.ts`, sem lib nova). Segundos e milissegundos zerados são exigidos, senão `14:00:00.001` escaparia do índice. A UI também passou a usar `BARBERSHOP_TIMEZONE` (issue #2): grade, "hoje", ocupação, card e resumo são calculados e exibidos em Brasília pelos helpers de `booking-schedule.ts`, e `getBookings` recebe `day` (`yyyy-MM-dd`) em vez de `date`.
- Pontos de encaixe para o futuro painel da barbearia: a grade e o fuso, hoje globais, viram configuração por barbearia (as constantes, `isWithinBookingSchedule`, os helpers `getBarbershop*` e os componentes que os usam, `ServiceItem`, `BookingSummary` e `BookingItem`, são o lugar a trocar), e a detecção de conflito (`booking-errors.ts` e o índice) é trocada pela checagem de sobreposição de intervalos.

## Alternativas consideradas

- Transação `Serializable` sem constraint: depende de retry, é mais frágil e não protege escritas fora da action.
- "Hold" temporário do horário: mais complexo (expiração, estado extra); fica no backlog.
- Unicidade por barbearia com `barbershopId` desnormalizado em `Booking`: mudaria a regra RN-DI-06 (ocupação por serviço) sem definição de negócio.

## Consequências

- Provisória: quando existir agenda por barbeiro com duração de serviço (painel da barbearia), o conflito passa a ser sobreposição de intervalos, provavelmente por exclusion constraint ou checagem de sobreposição, e este ADR será substituído.
- Migrations já aplicadas não podem ser editadas (o checksum fica em `_prisma_migrations` e o `migrate dev` propõe reset); correções vão em nova migration.
- `prisma migrate dev --create-only` aborta em ambiente não interativo ao avisar do novo índice único. O arquivo foi escrito à mão a partir de `prisma migrate diff`.
- Aplicar migrations no banco real é passo do usuário no terminal (o classificador do modo auto bloqueia `migrate deploy`).
- Na tela, o conflito mantém o sheet aberto, limpa o horário e recarrega a lista do dia (RN-AG-05).
