# 0042 — Regras de agendamento por barbearia

- Status: aceita
- Data: 2026-12-28

## Contexto

A entrega 7a do roadmap `barber-schedule` dá a cada barbearia três regras além do intervalo da grade ([ADR 0032](0032-booking-duration-and-buffer-snapshot.md)): antecedência mínima para reservar, janela de reservas e prazo de cancelamento do cliente. Esta decisão **complementa** os ADRs [0025](0025-panel-barbershop-settings.md) (formulário e Salvar único) e [0035](0035-booking-grid-from-opening-hours.md) (grade pelo horário de funcionamento) e não contradiz nenhum ADR aceito. A entrega vai por PR ([ADR 0041](0041-pull-request-suggestion.md)).

## Decisão

- **Três colunas em `Barbershop`, não uma tabela de regras:** `minBookingLeadMinutes` (padrão 60), `bookingWindowDays` (padrão 30) e `cancellationDeadlineMinutes` (padrão 120), todas `Int NOT NULL DEFAULT` (`prisma/schema.prisma:76-78`). São valores 1:1 com a barbearia, como `slotIntervalMinutes`; uma tabela só acrescentaria um join e um upsert. Migration `20261228120000_add_barbershop_booking_rules`: só `ADD COLUMN`, aditiva e **compatível com o código anterior** (ADR 0041), então pode ser aplicada no banco de produção antes do merge.
- **Opções fechadas, em `app/_constants/booking.ts`:** antecedência `[0, 30, 60, 120, 240, 720, 1440]` minutos; janela `[7, 15, 30, 60, 90]` dias; prazo `[0, 60, 120, 240, 720, 1440]` minutos (0 = até o início). A validação zod do formulário aceita só valores dessas listas, como no intervalo.
- **`@default` do schema, `DEFAULT_*` de `booking.ts` e os valores do `prisma/qa-session.ts` mudam juntos** (60, 30 e 120), como já acontece com `slotIntervalMinutes`. O script do QA não importa de `app/`, então repete os valores.
- **Fonte única em `app/_lib/booking-schedule.ts`, sem import de servidor:** `getBookingWindowLastDay`, `getBookingRuleFailure` (`TOO_SOON` e `OUTSIDE_BOOKING_WINDOW`), `getCancellationDeadline` e `canClientCancel`. Regras: um início `S` é aceito se `S >= agora + antecedência`; o dia de Brasília de `S` deve ser `<= hoje + (janela - 1)` (**hoje é o 1º dia**); o cliente cancela se `agora < S - prazo`.
- **Prazo de cancelamento só para o cliente e pelo valor atual da barbearia,** sem snapshot na reserva: mudar o prazo vale também para as reservas já feitas. O cancelamento do OWNER pelo painel não tem prazo.
- **Antecedência e janela não afetam o Dashboard nem o painel** (visão operacional da barbearia). Valem para o cliente: `createBooking`, lista de horários e calendário.
- **Edição só pelo OWNER,** no mesmo formulário e Salvar transacional do ADR 0025. Sem lock novo: a regra é lida na transação do `createBooking` e vale a partir do instante em que muda; a ordem de locks não muda.
- **Para 7b (`booking-closed-days`) e 7c (`panel-time-blocks`):** enquanto houver reserva no período, o OWNER não consegue salvar um dia fechado ou um bloqueio; o sistema lista as reservas e ele as cancela antes pela Agenda (padrão da remoção de barbeiro com reservas futuras).

### Entregue na etapa 1 (persistência)

Colunas e migration, constantes, as funções da fonte única (ainda sem chamador), zod, DTO `PanelBarbershopSettings`, leitura em `getPanelBarbershopSettings`, gravação no mesmo `barbershop.update` do `updatePanelBarbershopSettings`, `defaultValues` do formulário (sem Selects ainda; o Salvar mantém os valores) e `qa:session --reset` restaurando 60/30/120. 

### Entregue na etapa 2 (servidor e lista de horários)

- **Códigos novos:** `TOO_SOON` e `OUTSIDE_BOOKING_WINDOW` em `BOOKING_ERROR_CODES` e `CANCEL_DEADLINE_PASSED` em `CANCEL_BOOKING_ERROR_CODES`, com mensagens em português. `BookingRuleFailure` é derivado de `BOOKING_ERROR_CODES`, então os literais não se duplicam.
- **`createBooking`:** lê `minBookingLeadMinutes` e `bookingWindowDays` na consulta do serviço e chama `getBookingRuleFailure` dentro da transação, depois de `SERVICE_NOT_FOUND` e `SERVICE_UNAVAILABLE` e antes do horário de funcionamento; o resultado sai como valor de retorno. O `PAST_DATE` continua fora da transação, e a ordem de locks não muda.
- **`getBookings` e `getBarberTimeList`:** o `DayAvailability` traz as duas regras (e `EMPTY_DAY_AVAILABILITY` usa os `DEFAULT_*`); a lista do cliente tira os horários antes de agora + antecedência (`getEarliestBookingStart`) e devolve `[]` depois do último dia da janela.
- **`deleteBooking`:** lê a reserva e o prazo atual da barbearia; `canClientCancel` usa `getClientCancelCutoff` (`início > agora + prazo`, com a fórmula num lugar só). O `deleteMany` repete o critério no `where` com o mesmo `now` e, com `count` 0, uma releitura distingue `CANCEL_DEADLINE_PASSED` (a reserva ainda existe) de `NOT_FOUND`. Isso também faz o servidor recusar o cancelamento de reserva já iniciada (fecha a observação antiga de `cancellation.md`). `cancelPanelBooking` não muda.
- **`ClientBooking`:** ganha `cancelDeadline` e `hasCancelDeadline` para a UI.

### Entregue na etapa 3 (interface)

- **Aba Regras:** três `Select` novos (antecedência, janela e prazo), com as opções das listas de `booking.ts` e ajudas que dizem que a antecedência não é lembrete, mostram a data do último dia da janela e avisam que o prazo vale também para as reservas já feitas e que o cancelamento pelo painel continua livre. O "primeiro erro leva à aba" cobre os quatro campos (`RULES_FIELDS`).
- **Calendário da reserva:** a página passa `bookingWindowDays` ao `ServiceItem`, que limita o `Calendar` com `endMonth` e `{ after }` (sem dica de texto da data final). `TOO_SOON` e `OUTSIDE_BOOKING_WINDOW` entram em `RELOAD_TIMES_CODES` (a segunda também faz `router.refresh()`).
- **`/bookings`:** nota `BookingCancelDeadlineNote` com o prazo em Brasília; o botão de cancelar some depois do prazo (a decisão continua do servidor) e, com prazo 0, não há nota.
- **Sugestão do reviewer não aplicada:** `SPOKEN_DURATIONS` é `Record<number, string>`, então uma opção nova nas listas sairia como "undefined" sem erro de tipo; tipar a chave pela união das listas ou usar `formatDuration` como alternativa.

## Alternativas consideradas

- Tabela `BarbershopBookingRule`: descartada, só acrescentaria join e upsert para valores 1:1.
- Gravar o prazo na reserva (snapshot): descartado; o prazo atual da barbearia vale para todas.
- Aplicar antecedência e janela no Dashboard e no painel: descartado nesta entrega (o botão "Novo" da Agenda não existe).

## Consequências

- Com o padrão de 1 h de antecedência, os horários de hoje nas próximas horas deixam de ser oferecidos (antes só os passados) quando a etapa 2 entrar.
- Todas as barbearias recebem os padrões pela migration.
- Regras de negócio: RN-DI-15, RN-DI-16 e RN-CA-09 (etapa 2) e RN-PA-110 (persistência); a UI da etapa 3 revisou RN-PA-79 e RN-PA-110 (aba Regras), RN-DI-02 e RN-DI-16 (calendário) e RN-CA-01 e RN-CA-09 (prazo no `/bookings`).
