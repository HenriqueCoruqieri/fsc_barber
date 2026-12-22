# 0032 — Ocupação por duração e folga, grade configurável por barbearia

- Status: aceita (parcialmente substituída por 0033, que remove a folga e `bufferAtBooking`, e por 0035, que não aceita mais término depois do fechamento)
- Data: 2026-12-16

## Contexto

A duração do serviço (`BarbershopService.durationMinutes`, ADR 0021) não ocupava a agenda do barbeiro: a reserva só bloqueava o horário de início (ADRs 0016 e 0028) e a grade era fixa de 30 em 30 minutos. O objetivo é que cada reserva ocupe o barbeiro de `[início, início + duração + folga)` e que a grade tenha intervalo configurável por barbearia. Este ADR complementa os ADRs [0021](0021-booking-price-snapshot-duration-opening-hours.md) e [0028](0028-booking-per-barber.md) e substitui parcialmente o [0024](0024-panel-services-catalog.md) no ponto "A duração alterada vale para as reservas existentes".

## Decisão

**Snapshots na reserva (etapa 1):**
- `Booking.durationAtBooking` (duração do serviço, minutos) e `Booking.bufferAtBooking` (folga, minutos): `Int` obrigatórios, sem default no banco, gravados pelo `createBooking`, no padrão do `priceAtBooking`. Mudar a duração do serviço ou o intervalo da barbearia vale só para reservas novas (evita aumentar retroativamente a ocupação de reservas já marcadas).
- A folga é **um passo da grade**: o `slotIntervalMinutes` da barbearia no momento da reserva.
- `Barbershop.slotIntervalMinutes` (`Int`, `@default(10)`). Opções em `BOOKING_SLOT_INTERVAL_OPTIONS` (10, 15, 20, 30 e 60) e padrão em `DEFAULT_BOOKING_SLOT_INTERVAL_MINUTES` (`app/_constants/booking.ts`). O `@default(10)` do schema e a constante **precisam mudar juntos**. Todas as opções dividem os 600 minutos entre 08:00 e 18:00, então 18:00 sempre está na grade.
- Migration `20261217015729_booking_duration_snapshot`: coluna da barbearia com default 10; colunas de `Booking` criadas nulas, preenchidas (`durationMinutes` do serviço e `slotIntervalMinutes` da barbearia) e então `NOT NULL`.
- Agenda e Dashboard leem `durationAtBooking` (sem a folga) para término, duração exibida e "Em atendimento".

**Grade e conflito por sobreposição (etapa 2):**
- `BOOKING_SLOT_INTERVAL_MINUTES` (30) foi removido. A grade é `getBookingTimeList(intervalMinutes)` e o servidor valida com `isWithinBookingSchedule(date, intervalMinutes)`, ambos com o intervalo da barbearia (61 horários com 10 min). Qualquer início até 18:00, inclusive, é válido, mesmo que o serviço e a folga passem do fechamento.
- **Regra de conflito com fonte única** em `app/_lib/booking-barbers.ts` (`overlaps`, `getFreeBarbersAt`, `isBarberBusyAt`): a reserva nova ocupa `[S, S + d + b)` (`d` = duração atual do serviço, `b` = intervalo atual da barbearia) e conflita com a existente do mesmo barbeiro `[s, s + durationAtBooking + bufferAtBooking)` se `s < S + d + b` e `s + dAt + bAt > S`. Cada ocupação tem a própria folga no fim (simetria): o serviço novo precisa terminar com a folga antes da próxima reserva. O cliente (`getFreeBarbersAt`, que usa `serviceDurationMinutes` e `slotIntervalMinutes` do `getBookings`) e o servidor usam o mesmo `overlaps`.
- **`getBookings`** devolve `{ barbers, busy: { barberId, start, end }[], slotIntervalMinutes, serviceDurationMinutes }` (minutos desde 00:00 de Brasília; barbeiros só com id, nome, imagem e iniciais).
- **`createBooking`:** a validação da grade passa para dentro da transação (com o intervalo lido do serviço); o lock do vínculo `BarbershopMember` do barbeiro passa de `FOR SHARE` para `FOR UPDATE`, o que serializa as reservas do mesmo barbeiro, mantendo a ordem serviço (`FOR SHARE`) → vínculo (ADR 0028). Busca as reservas do barbeiro com `date` em `[S - MAX_BOOKING_OCCUPANCY_MINUTES, S + d + b)`, filtra a sobreposição em memória e devolve `SLOT_TAKEN` como valor de retorno. O índice único `(barberId, date)` fica como reforço (`P2002` também vira `SLOT_TAKEN`).
- **`MAX_BOOKING_OCCUPANCY_MINUTES` (300)** precisa cobrir a maior duração de `PANEL_SERVICE_DURATION_OPTIONS` (240, `app/_lib/panel-service-schemas.ts`) mais o maior valor de `BOOKING_SLOT_INTERVAL_OPTIONS` (60), e **muda junto com essas listas**: se uma delas crescer sem o valor, a janela de conflito fica curta, sem erro. Com 300, a última reserva do dia (início às 18:00) termina às 23:00, então a leitura de um dia em `getBookings` não precisa do dia seguinte.
- **Dashboard:** o "próximo horário livre" usa a grade da barbearia e `isBarberBusyAt`: um barbeiro está livre em `t` quando nenhuma ocupação dele contém `t` (`s <= t < s + dAt + bAt`).

**Persistência do intervalo (etapa 3, implementada):** `slotIntervalMinutes` entra em `PanelBarbershopSettings` e é gravado por `updatePanelBarbershopSettings` (só OWNER, `barbershopId` do vínculo, mesma transação), validado por zod contra `BOOKING_SLOT_INTERVAL_OPTIONS` (RN-PA-79). **UI do intervalo (etapa 4, implementada):** a aba Regras das configurações tem o `Select` "Intervalo entre horários" (`app/_components/panel-barbershop-rules-fields.tsx`), com ajuda dinâmica que avisa que a mudança vale só para reservas novas. **Sheet do cliente (etapa 5, implementada):** o resumo da reserva mostra a linha "Duração" (`BookingSummary`, prop opcional `durationMinutes`, `formatPanelDuration`), só no sheet de reserva; a faixa horizontal de até 61 horários foi mantida (decisão do usuário, sem grade), com `overscroll-x-contain` e o helper `scrollInlineIntoViewOnMount` (irmão de `scrollIntoViewOnMount`) para centralizar o horário selecionado. Todas as etapas do plano estão concluídas.

## Alternativas consideradas

- Ler a duração e o intervalo atuais para todas as reservas: mais simples, mas retroativo (editar o serviço ou o intervalo mudaria reservas já marcadas e poderia criar sobreposições).
- Folga com valor próprio, diferente do intervalo: fora de escopo.
- Exclusion constraint (`btree_gist`/`tstzrange`) para o conflito: exigiria SQL manual que o Prisma 6 não representa e falharia pela sobreposição passada já existente.
- Derivar `MAX_BOOKING_OCCUPANCY_MINUTES` das duas listas: sugerido na revisão; por ora o valor é fixo e a dependência fica registrada aqui e na constante. **Resolvido:** hoje o `MAX_BOOKING_OCCUPANCY_MINUTES` (240) é derivado de `SERVICE_DURATION_OPTIONS_MINUTES` em `app/_constants/booking.ts`.

## Consequências

- **Substitui parcialmente o 0024:** editar a duração de um serviço não altera mais término, duração nem status das reservas existentes (o preço já era preservado por `priceAtBooking`).
- **Substitui a consequência do 0028** "A duração do serviço ainda não bloqueia horários seguintes": agora bloqueia, com a folga.
- Todo ponto que cria `Booking` (action, `qa:session`, seed futuro) precisa informar `durationAtBooking` e `bufferAtBooking`.
- A grade das barbearias existentes passou de 30 para 10 minutos (padrão), e o `FOR UPDATE` no vínculo faz "Atende clientes" e a remoção de membro esperarem reservas em andamento do mesmo barbeiro (sem ciclo de locks).
- Mudar o intervalo com reservas futuras é permitido: elas continuam válidas e aparecem na Agenda mesmo fora da nova grade. Se o intervalo mudar durante uma reserva, vale o lido na transação; um início fora da grade volta `OUTSIDE_SCHEDULE` e o sheet recarrega o dia.
- Existe 1 par de reservas passadas que já se sobrepõem; não é alterado.
