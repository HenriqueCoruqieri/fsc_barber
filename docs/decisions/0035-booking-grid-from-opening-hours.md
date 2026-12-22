# 0035 — Grade de reserva pelo horário de funcionamento

- Status: aceita (implementada; etapas 1 e 2 concluídas)
- Data: 2026-12-21

## Contexto

A grade de reserva era fixa, de 08:00 a 18:00 inclusive, igual para todas as barbearias (ADR 0032, que aceitava início até 18:00 mesmo que o serviço passasse do fechamento), e o horário de funcionamento (`BarbershopOpeningHour`, ADR 0021) servia só para exibição no painel (ADR 0025). Isso fazia o cliente reservar às 18:00 numa barbearia que fecha às 18:00 e ignorar dias fechados. Este ADR substitui parcialmente os ADRs 0021 (horário só leitura, "a grade não o usa"), 0025 (horário só para exibição) e 0032 (início até 18:00 inclusive).

## Decisão

- **Fonte do horário:** o `BarbershopOpeningHour` da barbearia para o dia da semana em Brasília (`getBarbershopWeekday`). `opensAt`/`closesAt` nulos, ou ausência de registro, significam barbearia fechada no dia.
- **Grade a partir da abertura, fechamento exclusivo, serviço termina até o fechamento:** os horários são `opensAt`, `opensAt + intervalo`, ... e um início `t` só vale se `t < closesAt` e `t + duração do serviço <= closesAt`. Ex.: fecha às 18:00, serviço de 30 min: último início às 17:30. Dia fechado não tem horários. Isso **reverte** a decisão do 0032 de aceitar término depois do fechamento.
- **Fonte única da grade** em `app/_lib/booking-schedule.ts` (sem imports de servidor, usada por cliente e servidor): `getBookingTimeList(BookingGridOptions)` e `isWithinBookingSchedule(date, BookingGridOptions)`, com `BookingGridOptions = { opensAt, closesAt, intervalMinutes, durationMinutes }` (`durationMinutes: 0` no Dashboard, sem serviço definido). `BOOKING_OPENING_TIME` e `BOOKING_CLOSING_TIME` foram removidas de `app/_constants/booking.ts`.
- **`getBookings`** lê o horário do dia e devolve `opensAt`/`closesAt` em `DayAvailability`; em dia fechado devolve `barbers: []`, `busy: []` e `opensAt`/`closesAt` nulos (o cliente reconhece "fechado" por `opensAt === null`). `getBarberTimeList` monta a grade com esses valores.
- **`createBooking`** lê, dentro da transação, o `BarbershopOpeningHour` do dia da data e valida com `isWithinBookingSchedule` (incluindo a duração do serviço); dia fechado ou horário fora da grade devolvem `OUTSIDE_SCHEDULE`. Sem lock no horário (como no intervalo, ADR 0032): se mudar durante a reserva, vale o valor lido. A ordem de locks não muda.
- **Dashboard:** o "próximo horário livre" usa `getBookingTimeList` com o horário de hoje e `durationMinutes: 0`.
- **Dias abertos para o calendário:** `getBarbershopOpenWeekdays(barbershopId)` (`app/_data/get-barbershop-open-weekdays.ts`) devolve os `weekday` abertos. A página pública (`app/(client)/barbershops/[id]/page.tsx`) o chama e passa `openWeekdays` ao `ServiceItem`, que desabilita no calendário os dias da semana fechados (`dayOfWeek`, junto com `before: hoje`) e mostra uma dica com os dias fechados; é horário de funcionamento (público), sem dado de barbeiro. Se o horário mudar com o sheet aberto, `getBookings` devolve `closed: true` e o sheet mostra "Barbearia fechada neste dia"; o `closed` é um campo explícito de `DayAvailability`, para não confundir dia fechado com sessão ausente ou serviço inexistente (`opensAt === null` também vale nesses casos).
- **Mudar o horário vale só para reservas novas:** reservas futuras fora do novo horário continuam válidas e aparecem na Agenda. Não há aviso nem bloqueio ao salvar.
- Sem migration; o término até o fechamento (`closesAt` <= 23:45) impede que uma reserva nova invada o dia seguinte, então `MAX_BOOKING_OCCUPANCY_MINUTES` (240) não muda. Hoje o valor é derivado de `SERVICE_DURATION_OPTIONS_MINUTES` (`app/_constants/booking.ts`).

## Alternativas consideradas

- Permitir terminar depois do fechamento: risco de virar a meia-noite e inconsistência com o painel.
- Grade alinhada a múltiplos do intervalo: a abertura quebrada (ex.: 08:15) deixaria de ser o primeiro horário.
- Dia fechado selecionável no calendário: descartado em favor de desabilitá-lo (implementado na etapa 2).
- Bloquear o Salvar das Configurações com reservas futuras fora do horário: fora de escopo.

## Consequências

- O 18:00 deixa de ser oferecido (fechamento exclusivo) e o último horário depende da duração do serviço.
- O horário da barbearia deixa de ser só para exibição: vale para a reserva do cliente (RN-DI-01).
- **Resolvido na etapa 2:** o dia fechado deixou de ser selecionável no calendário e, se o horário mudar com o sheet aberto, o estado "Barbearia fechada neste dia" substitui a mensagem provisória de "nenhum barbeiro disponível".
- O subtítulo da aba Horários das Configurações passou a dizer que os clientes só reservam dentro do horário e que dias fechados ficam indisponíveis.
