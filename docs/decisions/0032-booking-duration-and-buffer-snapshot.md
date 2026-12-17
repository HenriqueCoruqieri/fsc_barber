# 0032 — Duração e folga gravadas na reserva, grade configurável por barbearia

- Status: aceita (em implementação; este registro cobre a etapa 1, o restante é completado nas etapas seguintes)
- Data: 2026-12-16

## Contexto

A duração do serviço (`BarbershopService.durationMinutes`, ADR 0021) ainda não ocupa a agenda do barbeiro: a reserva só bloqueia o horário de início (ADRs 0016 e 0028) e a grade é fixa de 30 em 30 minutos. O objetivo é que cada reserva ocupe o barbeiro de `[início, início + duração + folga)` e que o OWNER escolha o intervalo da grade. Este ADR complementa os ADRs [0021](0021-booking-price-snapshot-duration-opening-hours.md) e [0028](0028-booking-per-barber.md) e substitui parcialmente o [0024](0024-panel-services-catalog.md) no ponto "A duração alterada vale para as reservas existentes".

## Decisão

Etapa 1 (implementada):

- **Snapshots na reserva:** `Booking.durationAtBooking` (duração do serviço, em minutos) e `Booking.bufferAtBooking` (folga, em minutos), `Int` obrigatórios e sem default no banco, gravados pelo `createBooking` (`app/_actions/create-booking.ts`), no padrão do `priceAtBooking`. Mudar a duração do serviço ou o intervalo da barbearia vale só para reservas novas: as existentes mantêm o que foi gravado (isso evita aumentar retroativamente a ocupação de reservas já marcadas).
- **Folga = um passo da grade:** a folga gravada é o `slotIntervalMinutes` da barbearia no momento da reserva.
- **`Barbershop.slotIntervalMinutes`** (`Int`, `@default(10)`): intervalo da grade por barbearia. Opções permitidas em `BOOKING_SLOT_INTERVAL_OPTIONS` (10, 15, 20, 30 e 60) e padrão em `DEFAULT_BOOKING_SLOT_INTERVAL_MINUTES` (`app/_constants/booking.ts`). O `@default(10)` do schema e a constante **precisam mudar juntos**. Todas as opções dividem os 600 minutos entre 08:00 e 18:00.
- **Migration** `20261217015729_booking_duration_snapshot`: adiciona `slotIntervalMinutes` com default 10; adiciona as duas colunas de `Booking` como nulas, preenche (`durationAtBooking` = `durationMinutes` do serviço; `bufferAtBooking` = `slotIntervalMinutes` da barbearia) e então aplica `NOT NULL`.
- **Leitura:** a Agenda e o Dashboard do painel usam `durationAtBooking` (e não mais `service.durationMinutes`) para o horário de fim, a duração exibida e o status "Em atendimento" (sem a folga).

Previsto para as etapas seguintes (ainda **não implementado**): conflito por sobreposição de intervalos de ocupação com `FOR UPDATE` no vínculo do barbeiro (sem exclusion constraint), grade por barbearia no cliente, campo do intervalo nas configurações do painel e duração no resumo da reserva. Este ADR será completado quando entrarem.

## Alternativas consideradas

- Ler a duração e o intervalo atuais para todas as reservas: mais simples, mas retroativo (editar o serviço ou o intervalo mudaria reservas já marcadas e poderia criar sobreposições).
- Folga com valor próprio, diferente do intervalo: fora de escopo.
- Exclusion constraint (`btree_gist`/`tstzrange`) para o conflito: exigiria SQL manual que o Prisma 6 não representa e falharia pela sobreposição passada existente.

## Consequências

- **Substitui parcialmente o 0024:** editar a duração de um serviço não altera mais o término, a duração nem o status das reservas existentes na Agenda e no Dashboard (o preço já era preservado por `priceAtBooking`).
- A migration deixa `Booking` sem default para as duas colunas: todo ponto que cria `Booking` (action, `qa:session`, seed futuro) precisa informá-las.
- Nesta etapa a grade do cliente e o conflito de reserva continuam como antes (30 min; só o início bloqueia); a consequência do ADR 0028 "A duração do serviço ainda não bloqueia horários seguintes" segue válida até a etapa 2.
- Existe 1 par de reservas passadas que já se sobrepõem; não é alterado.
