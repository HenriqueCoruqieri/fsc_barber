# Agendamento

| ID | Regra | Fonte |
|---|---|---|
| RN-AG-01 | Só usuário autenticado reserva. Sem sessão, "Reservar" abre o diálogo de login. | `app/_components/service-item.tsx:113-118,338-345` |
| RN-AG-02 | No servidor, sem sessão (`user.id` ausente) `createBooking` não lança erro: retorna `{ error: "Faça login para reservar.", code: "UNAUTHENTICATED" }`. | `app/_actions/create-booking.ts:36-40`; `app/_constants/booking.ts:7,20` |
| RN-AG-03 | A reserva grava só `userId` (da sessão), `serviceId` e `date`. Não há barbeiro, duração, status nem preço gravados. | `app/_actions/create-booking.ts:57-60`; modelo `Booking` em `prisma/schema.prisma:85-94` |
| RN-AG-04 | "Confirmar" fica desabilitado sem dia e horário selecionados. | `app/_components/service-item.tsx:313-328` (`disabled` na linha 315) |
| RN-AG-05 | Sucesso: toast "Reserva concluída!" com ação "Ver agendamentos" que leva a `/bookings`. O sheet só fecha (limpando dia, horário e lista) no sucesso. Erro: se o `createBooking` retorna `error`, o sheet continua aberto e a tela mostra o toast com a mensagem do código; falha inesperada no cliente (exceção) mostra "Erro ao criar reserva". Em `SLOT_TAKEN`, `PAST_DATE` e `OUTSIDE_SCHEDULE`, o dia é mantido, o horário é limpo, a lista do dia é recarregada com `getBookings` (falha na recarga é ignorada), o foco vai para o grupo "Horários disponíveis" e uma região `sr-only` anuncia "Horários atualizados. N horários disponíveis." (ou que não há horários); a recarga é descartada se o usuário já trocou de dia. Nos demais códigos (`UNAUTHENTICATED`, `INVALID_INPUT`, `SERVICE_NOT_FOUND`, `UNKNOWN`) só aparece o toast, mantendo dia e horário. Durante o envio o botão mostra "Confirmando..." (`aria-busy`/`aria-disabled`), os horários ficam desabilitados, o clique duplo é ignorado (`isSubmitting`) e fechar o sheet (X, fora, Esc) é bloqueado. | `app/_components/service-item.tsx:49-53,129-132,144-200,313-328`; mensagens em `app/_constants/booking.ts:19-28` |
| RN-AG-06 | O servidor valida, nesta ordem: sessão (`UNAUTHENTICATED`); entrada com zod, `serviceId` uuid e `date` data (`INVALID_INPUT`); data passada, `date <= agora` (`PAST_DATE`); horário dentro da grade, em fuso de Brasília, com segundos e milissegundos zerados (`OUTSIDE_SCHEDULE`); e, por fim, o conflito pelo índice único `(serviceId, date)`: o primeiro a confirmar fica com o horário e o segundo recebe `SLOT_TAKEN`. Serviço inexistente (FK) retorna `SERVICE_NOT_FOUND` e qualquer outro erro, `UNKNOWN` (logado no servidor). A action nunca lança erro para o cliente: retorna `{ error; code }` ou `{ success: true }`. Um horário futuro de hoje continua reservável (RN-DI-03). | `app/_actions/create-booking.ts:19-22,33-74`; `app/_lib/booking-schedule.ts:40-60`; `app/_lib/booking-errors.ts:12-38`; `prisma/schema.prisma:96`; códigos em `app/_constants/booking.ts:6-14` |
| RN-AG-07 | O status é derivado da data, sem campo no banco: "Confirmado" se `isFuture(date)`, senão "Concluído". | `app/_components/booking-item.tsx:55` |
| RN-AG-07a | A data e a hora exibidas no card de `/bookings` e da home (`BookingItem`) e no resumo do sheet de reserva (`BookingSummary`) são sempre as de Brasília (`getBarbershopDay`/`getBarbershopTime`), independente do fuso do navegador. A hora escolhida vira o instante da reserva por `barbershopDateTimeToDate`. | `app/_components/booking-item.tsx:60,103-109`; `app/_components/booking-summary.tsx:27,45-53`; `app/_components/service-item.tsx:102-108` |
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
