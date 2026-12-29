# 0044 — Bloqueio de horário por barbeiro

- Status: aceita (entrega completa: etapas 1 a 3 de `panel-time-blocks`)
- Data: 2026-12-30

## Contexto

A entrega 7c do roadmap `barber-schedule` permite ao OWNER bloquear um intervalo de um dia para **um barbeiro** (ex.: reunião com fornecedor, 15:00 a 17:00). Esta decisão **complementa** os ADRs [0028](0028-booking-per-barber.md) (ordem de locks e elegibilidade do barbeiro), [0032](0032-booking-duration-and-buffer-snapshot.md) (lock do vínculo no `createBooking`), [0038](0038-panel-agenda-barber-scope.md) (escopo por papel) e [0043](0043-barbershop-closures.md) (fechamentos por data, horário efetivo e bloqueio de salvar com reservas) e não contradiz nenhum ADR aceito. A entrega vai por PR ([ADR 0041](0041-pull-request-suggestion.md)).

## Decisão

- **Tabela `BarberTimeBlock`:** `day` `@db.Date`, `startMinute` e `endMinute` `Int` (minutos desde 00:00 de Brasília, fim exclusivo), `reason String?` (até 40 caracteres; vazio vira `null`) e `createdAt`, com FK para `Barbershop` e FK **composta** `(memberId, barbershopId)` → `BarbershopMember(id, barbershopId)` (apoiada no `@@unique([id, barbershopId])` existente, como em `BarberService`), ambas `onDelete: Cascade`: o bloqueio some quando o barbeiro sai da equipe. Índices `(memberId, day)` e `(barbershopId, day)` (`prisma/schema.prisma:136-150`). Migration `20261230120000_add_barber_time_blocks`: só `CREATE TABLE`, índices e FKs, aditiva e **compatível com o código anterior** (ADR 0041), então pode ser aplicada no banco de produção antes do merge.
- **Só bloqueio pontual:** um dia, com início e fim, para um barbeiro; sem repetição nem edição (remover e criar de novo). O `@db.Date` só se converte por `barbershopDayToDbDate` e `dbDateToBarbershopDay` (convenção do ADR 0043).
- **Regras da criação** (`createPanelTimeBlock`, só OWNER): dia de hoje a hoje + 365 (`OUT_OF_RANGE`); hoje, início depois de agora (`PAST_TIME`); o barbeiro precisa ser elegível por `bookableBarberWhere(barbershopId)` (`BARBER_UNAVAILABLE`); o bloqueio precisa ficar dentro do **horário efetivo** do dia (`getEffectiveDayHours`, semana mais fechamento; dia fechado ou fora da faixa: `OUTSIDE_HOURS` com mensagem montada no servidor); sem sobreposição com outro bloqueio do mesmo barbeiro (`OVERLAPS`, pela fonte única `overlaps`); e **reservas do barbeiro** que se sobrepõem ao intervalo bloqueiam o salvar (`HAS_BOOKINGS`, com até 20 itens do mesmo contrato `PanelClosureConflict` do fechamento).
- **Só reservas que começam a partir de agora bloqueiam,** como na 7b (ADR 0043): uma reserva já em andamento que invade o início do bloqueio não entra no conflito, porque o `cancelPanelBooking` só cancela reservas futuras e listá-la deixaria o OWNER sem saída. Para o cliente, a reserva em andamento e o bloqueio seguem ocupando o barbeiro, então não há risco de reserva dupla.
- **Lock da criação: só o vínculo do barbeiro com `FOR UPDATE`** (`SELECT 1 FROM "BarbershopMember" WHERE "id" = ... AND "barbershopId" = ... FOR UPDATE`), a mesma linha que o `createBooking` trava, depois de resolver o vínculo e **antes** de reler a elegibilidade, o horário efetivo e o fechamento, os bloqueios e as reservas. Serializa reserva × bloqueio e bloqueio × bloqueio do mesmo barbeiro, sem travar serviço, `Barbershop` nem outros vínculos. **Sem ciclo com o `createPanelClosure`** (barbearia `FOR NO KEY UPDATE` → todos os vínculos `FOR UPDATE ORDER BY "id"`): o bloqueio pede um vínculo só e nada que o fechamento segure; o `INSERT` só pega `FOR KEY SHARE` em `Barbershop` e no vínculo (já travado), que não conflita com o `FOR NO KEY UPDATE`. A ordem serviço → vínculo → tokens → `User` (ADR 0028) não muda; a exclusão em cascata de `removeTeamMember` espera o mesmo vínculo.
- **Remover** (`removePanelTimeBlock`, só OWNER): `deleteMany` por `id` e `barbershopId` **e** "ainda não terminou" (`day > hoje`, ou `day = hoje` e `endMinute > agora`), com a condição no servidor; sem lock; `count` 0 devolve `NOT_FOUND`. Bloqueios passados ficam só para leitura.
- **Bloqueio em dia fechado depois:** o fechamento prevalece; a Agenda esconde os cartões de bloqueio de um dia fechado (`hoursLabel` nulo). O `createPanelClosure` não confere bloqueios.
- **Extração de `toPanelClosureConflict`** (`app/_lib/barbershop-closures.ts`): o mapeamento da reserva em conflito (data, hora, cliente, barbeiro e link da Agenda) vira função única, usada pelo fechamento e pelo bloqueio.
- **`DEFAULT_BARBER_NAME` ("Barbeiro")** passa a `app/_constants/booking.ts`, ao lado de `NO_BARBER_LABEL`, e substitui os literais da Agenda, do Dashboard, do `getBookings` e do `updatePanelService`.

### Entregue na etapa 1 (tabela, actions e DTOs)

Tabela e migration, `app/_constants/time-blocks.ts`, zod (`panel-time-block-schemas.ts`), `panel-time-block.ts` (tipos), `barber-time-blocks.ts` (`findBarberBlocksForDay`, `findBlocksForDayRange` e `toBusySlot`; os dois últimos ainda sem uso, para a etapa 3), as actions `createPanelTimeBlock` e `removePanelTimeBlock`, e os DTOs: `PanelAgenda` ganha `blocks`, `blockBarbers` e `canBlock`, e `PanelDashboard` ganha `canBlock`, `blockBarbers` e `today`. O `qa:session --reset` apaga os bloqueios da Barbearia QA. Nesta etapa não havia interface nem efeito.

### Entregue na etapa 2 (interface do OWNER)

Sheet "Bloquear horário" (`PanelTimeBlockSheet`, com `PanelTimeBlockDayPicker` e o gatilho `PanelTimeBlockTrigger`), aberto por um cadeado no cabeçalho da Agenda e por um botão abaixo do card de status do Dashboard, só para o OWNER; cartões de bloqueio na lista do dia (`PanelAgendaBlockItem`, reserva primeiro no empate de horário) com o detalhe e a remoção (`PanelTimeBlockDetailSheet`, só `canRemove`; o BARBER só lê). Os códigos da action viram erro de campo (dia, barbeiro, início), o bloco de conflitos do fechamento (`PanelClosureConflicts` passou a aceitar `title` e `description`) ou toast. A linha "agora" passou a considerar também os bloqueios: o DTO `PanelAgenda` deixou de ter `nowIndex` e a posição é calculada pelo `PanelAgendaDayList` sobre a lista mista; o bloqueio não entra no resumo "N agendamentos". Nesta etapa o bloqueio ainda não valia para o cliente nem para o Dashboard, embora o texto do Sheet já citasse o cliente (resolvido na etapa 3).

### Entregue na etapa 3 (bloqueio como ocupação)

- **`getBookings`:** lê os bloqueios do dia da barbearia (`findBlocksForDayRange`, em paralelo) e os soma ao `busy` como `{ barberId, start, end }` (`toBusySlot`), só para barbeiros da lista elegível do serviço; o motivo e o id nunca saem do servidor, e a tela não ganhou lógica (`isBarberFreeAt` e `getBarberTimeList`).
- **`createBooking`:** a elegibilidade virou `findFirst` (mesmo `bookableBarberWhere`) para obter o id do vínculo; depois do horário efetivo e do `OUTSIDE_SCHEDULE` e antes das reservas, lê os bloqueios do vínculo no dia (`findBarberBlocksForDay`) e, com sobreposição (`overlaps`), devolve o código novo `BARBER_BLOCKED`, em `RELOAD_TIMES_CODES` na tela (recarga como `SLOT_TAKEN`). **Sem lock novo:** o `FOR UPDATE` do vínculo é o mesmo do `createPanelTimeBlock`, então reserva e bloqueio do mesmo barbeiro se serializam.
- **Dashboard:** os bloqueios de hoje entram no `busySlots` do "Próximo horário livre" e do rótulo "com <Nome>", com o escopo por papel do ADR 0038 (o BARBER só tem o próprio).
- **`TimeBlockClient`** passou a aceitar `Prisma.TransactionClient` ou `db` (o `db` estendido não é atribuível ao cliente de transação).

### Sugestões do reviewer não aplicadas

- **Leitura mais estreita dos bloqueios:** `findBlocksForDayRange(db, barbershopId, day, day)` no `getBookings` e no Dashboard lê os bloqueios de toda a barbearia, com `reason`, e filtra em memória; uma variante com `memberId: { in }` e `select` sem `reason` reduziria o tráfego e deixaria explícito que a action do cliente não lê o motivo. O ganho é pequeno; vale se a tabela crescer.
- **`findBlocksForDayRange` e `toBusySlot`** (sugestão da etapa 1) agora têm uso, então estão resolvidas.

## Alternativas consideradas

- Bloqueio recorrente (pausa fixa, "almoço todo dia"): fora de escopo; fica para uma entrega ligada ao expediente de cada barbeiro.
- Travar também `Barbershop` na criação: descartado; o vínculo do barbeiro basta e evita qualquer ciclo com o fechamento.
- Bloquear também as reservas já iniciadas: descartado (não há como cancelá-las pela Agenda).

## Consequências

- O bloqueio vale para o cliente (`busy` do `getBookings` e `BARBER_BLOCKED` no `createBooking`) e para o "Próximo horário livre" do Dashboard; o motivo só existe no painel.
- Regras de negócio: RN-PA-118 a 120 (etapa 1), RN-PA-121 a 124 (etapa 2), RN-DI-18 e RN-PA-125 (etapa 3).
