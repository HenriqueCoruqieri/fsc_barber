# Agendamento

| ID | Regra | Fonte |
|---|---|---|
| RN-AG-01 | Só usuário autenticado reserva. Sem sessão, "Reservar" abre o diálogo de login. | `app/_components/service-item.tsx:124-129` |
| RN-AG-02 | No servidor, sem sessão (`user.id` ausente) `createBooking` não lança erro: retorna `{ error: "Faça login para reservar.", code: "UNAUTHENTICATED" }`. | `app/_actions/create-booking.ts:36-40`; `app/_constants/booking.ts:7,20` |
| RN-AG-03 | A reserva grava só `userId` (da sessão), `serviceId` e `date`. Não há barbeiro, duração, status nem preço gravados. | `app/_actions/create-booking.ts:57-60`; modelo `Booking` em `prisma/schema.prisma:85-94` |
| RN-AG-04 | "Confirmar" fica desabilitado sem dia e horário selecionados. | `app/_components/service-item.tsx:273` |
| RN-AG-05 | Sucesso: toast "Reserva concluída!" com ação "Ver agendamentos" que leva a `/bookings`. Erro: se o `createBooking` retorna `error`, a tela mostra o toast com essa mensagem (inclusive o conflito `SLOT_TAKEN`); falha inesperada no cliente mostra "Erro ao criar reserva". O sheet ainda fecha no conflito e a lista não é recarregada (muda na etapa 3 do plano `booking-conflict`). | `app/_components/service-item.tsx:146-169`; mensagens em `app/_constants/booking.ts:19-28` |
| RN-AG-06 | O servidor valida, nesta ordem: sessão (`UNAUTHENTICATED`); entrada com zod, `serviceId` uuid e `date` data (`INVALID_INPUT`); data passada, `date <= agora` (`PAST_DATE`); horário dentro da grade, em fuso de Brasília, com segundos e milissegundos zerados (`OUTSIDE_SCHEDULE`); e, por fim, o conflito pelo índice único `(serviceId, date)`: o primeiro a confirmar fica com o horário e o segundo recebe `SLOT_TAKEN`. Serviço inexistente (FK) retorna `SERVICE_NOT_FOUND` e qualquer outro erro, `UNKNOWN` (logado no servidor). A action nunca lança erro para o cliente: retorna `{ error; code }` ou `{ success: true }`. Um horário futuro de hoje continua reservável (RN-DI-03). | `app/_actions/create-booking.ts:19-22,33-74`; `app/_lib/booking-schedule.ts:40-60`; `app/_lib/booking-errors.ts:12-38`; `prisma/schema.prisma:96`; códigos em `app/_constants/booking.ts:6-14` |
| RN-AG-07 | O status é derivado da data, sem campo no banco: "Confirmado" se `isFuture(date)`, senão "Concluído". | `app/_components/booking-item.tsx:55` |
| RN-AG-08 | `/bookings` exige login: sem sessão, redireciona para `/`. | `app/bookings/page.tsx:10-13` |
| RN-AG-09 | "Confirmados" = reservas do próprio usuário com `date >= agora`, em ordem crescente. | `app/_data/get-confirmed-bookings.ts:15-21,29-31` |
| RN-AG-10 | "Finalizados" = reservas do próprio usuário com `date < agora`, em ordem crescente. | `app/_data/get-concluded-bookings.ts:12-18,26-28` |
| RN-AG-11 | A home também lista as reservas confirmadas do usuário (vazio sem sessão). | `app/page.tsx:26`; `app/_data/get-confirmed-bookings.ts:11-13` |

## Não definido
- Limite de reservas por usuário.
- Antecedência máxima para reservar.
- Reagendamento.
- Horário de funcionamento por barbearia (a grade é fixa, ver [`availability.md`](availability.md)).
- Duração do serviço.
- Notificações ao usuário ou à barbearia.
