# 0033 — Ocupação do barbeiro sem folga

- Status: aceita
- Data: 2026-12-17

## Contexto

O [ADR 0032](0032-booking-duration-and-buffer-snapshot.md) fez cada reserva ocupar o barbeiro por `[início, início + duração + folga)`, com a folga igual a um passo da grade e gravada em `Booking.bufferAtBooking`. Ao testar, o usuário decidiu que não quer folga: o término exato do serviço deve ficar livre. Exemplo dele: com uma reserva de 30 min às 9:00, pode-se agendar 30 min às 8:30 (termina às 9:00) e também às 9:30. Este ADR substitui parcialmente o 0032 nos pontos de folga, `bufferAtBooking` e cálculo de `MAX_BOOKING_OCCUPANCY_MINUTES`.

## Decisão

- **Ocupação sem folga, antes ou depois:** uma reserva ocupa o barbeiro em `[início, início + durationAtBooking)`. A reserva nova `[S, S + d)` conflita com a existente `[s, s + dAt)` do mesmo barbeiro se `s < S + d` e `s + dAt > S` (`d` = duração atual do serviço). A regra continua com fonte única em `app/_lib/booking-barbers.ts` (`overlaps`, `getFreeBarbersAt`, `isBarberBusyAt`), usada por `createBooking`, `getBookings` e Dashboard.
- **`Booking.bufferAtBooking` removida** pela migration `20261217120000_drop_booking_buffer` (`DROP COLUMN`, autorizada pelo usuário). O código para de ler e gravar a coluna no mesmo commit. Tirar a folga só diminui ocupações, então não cria sobreposição nem exige preenchimento.
- **Vale para todas as reservas**, inclusive as futuras já gravadas com folga de 10: elas perdem a folga assim que a migration é aplicada.
- **O intervalo da barbearia (`slotIntervalMinutes`) define só a grade** de horários (RN-DI-01), sem efeito na ocupação.
- **`MAX_BOOKING_OCCUPANCY_MINUTES` passa de 300 para 240**, igual ao maior valor de `PANEL_SERVICE_DURATION_OPTIONS` (`app/_lib/panel-service-schemas.ts`). Deixa de depender de `BOOKING_SLOT_INTERVAL_OPTIONS`, mas **muda junto com `PANEL_SERVICE_DURATION_OPTIONS`**: se a maior duração crescer sem o valor, a janela de busca de conflito do `createBooking` fica curta, sem erro. (Sugestão do reviewer.) O último início (18:00) com 240 min termina às 22:00, no mesmo dia. **Resolvido:** `MAX_BOOKING_OCCUPANCY_MINUTES` passou a ser derivado de `SERVICE_DURATION_OPTIONS_MINUTES` (`app/_constants/booking.ts`), de onde `PANEL_SERVICE_DURATION_OPTIONS` também deriva; deixou de "mudar junto" à mão.
- Lock e ordem de locks não mudam (serviço `FOR SHARE` → vínculo `FOR UPDATE`, ADRs 0028 e 0032).

## Alternativas consideradas

- Manter a coluna gravando 0: guardaria um campo sem uso.
- Manter a folga só nas reservas antigas: duas regras de ocupação convivendo, sem ganho.
- Folga configurável: fora de escopo.

## Consequências

- Com uma reserva de 30 min às 9:00 e grade de 10, o barbeiro volta a aparecer às 8:30 e às 9:30; 9:00 a 9:20 continuam bloqueados.
- O "próximo horário livre" do Dashboard pode ficar mais cedo (o término exato fica livre).
- Permanecem do 0032: snapshot `durationAtBooking`, `slotIntervalMinutes` por barbearia, conflito por sobreposição e `FOR UPDATE` no vínculo.
- O texto de ajuda da aba Regras (`getIntervalHelp`) deixou de mencionar folga (etapa 2 do plano, concluída): diz que cada atendimento ocupa o barbeiro só pela duração do serviço.

## Nota de resolução (2026-12-21)

A fonte única citada acima passou a ser `overlaps`, `isBarberFreeAt`, `getBarberTimeList` e `isBarberBusyAt` ([ADR 0034](0034-barber-before-time-in-booking.md)): `getFreeBarbersAt` foi removido por falta de uso (refactor `refactor-barber-first-suggestions`). O texto da decisão acima é mantido como registro histórico.
