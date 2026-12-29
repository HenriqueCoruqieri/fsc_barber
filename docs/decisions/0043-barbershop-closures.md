# 0043 — Dias fechados por data

- Status: aceita
- Data: 2026-12-29

## Contexto

A entrega 7b do roadmap `barber-schedule` permite à barbearia fechar dias por data (dia inteiro, período ou horário especial de um dia), além dos horários da semana ([ADR 0035](0035-booking-grid-from-opening-hours.md)). Esta decisão **complementa** os ADRs [0024](0024-panel-service-management.md) e [0028](0028-booking-per-barber.md) (ordem de locks), [0035](0035-booking-grid-from-opening-hours.md) (grade) e [0042](0042-booking-rules-per-barbershop.md) (regras por barbearia, e a decisão de bloquear o salvar com reservas no período) e não contradiz nenhum ADR aceito. A entrega vai por PR ([ADR 0041](0041-pull-request-suggestion.md)).

## Decisão

- **Tabela `BarbershopClosure`:** `startDay` e `endDay` `@db.Date`, `opensAt` e `closesAt` `Int?` (ambos nulos = dia inteiro), `title` (1 a 60 caracteres), FK para `Barbershop` com `onDelete: Cascade` e índice `(barbershopId, endDay)` (`prisma/schema.prisma:100-112`). Migration `20261229120000_add_barbershop_closures`: só `CREATE TABLE`, índice e FK, aditiva e **compatível com o código anterior** (ADR 0041), então pode ser aplicada no banco de produção antes do merge. Sem `CHECK` no SQL (o Prisma não o modela e o drift do CI ficaria confuso); a validação fica no zod e na action.
- **`@db.Date` só pelos helpers:** o dia de Brasília (`yyyy-MM-dd`) vira `Date` por `barbershopDayToDbDate` (meia-noite UTC) e volta por `dbDateToBarbershopDay` (`toISOString().slice(0, 10)`), ambos em `app/_lib/booking-schedule.ts`. Nunca `new Date(day)` solto nem o fuso do servidor.
- **Horário efetivo = cruzamento, com fonte única:** `getEffectiveDayHours(weekly, closure)` (`booking-schedule.ts`) devolve `{ opensAt, closesAt }`: sem fechamento, a semana; fechamento de dia inteiro, fechado; horário especial, `max` das aberturas e `min` dos fechamentos; semana fechada ou cruzamento vazio, fechado. O horário especial só reduz e nunca abre um dia fechado na semana; se o OWNER mudar a semana depois, vale o cruzamento (sem revalidar fechamentos).
- **Sem sobreposição, sem edição, sem repetição anual:** cada dia tem no máximo um fechamento; o OWNER adiciona e remove. Período de até 90 dias (`MAX_CLOSURE_DAYS`); datas de hoje até hoje + 365 (`OUT_OF_RANGE`). Os passados ficam no banco, ocultos (a lista mostra `endDay >= hoje`).
- **Reservas no período bloqueiam o salvar** (decisão do ADR 0042): a action devolve `HAS_BOOKINGS` com até 20 reservas (mais o total) e um link da Agenda por reserva; o OWNER as cancela por lá. No horário especial, conflita a reserva cuja ocupação `[início, início + durationAtBooking)` não cabe no horário especial. **Só reservas que começam a partir de agora bloqueiam:** a reserva já iniciada não pode ser cancelada pela Agenda, então bloquear por ela impediria salvar sem saída; ela segue até terminar, mesmo com o dia fechado.
- **Locks na criação** (`createPanelClosure`, em `db.$transaction`): `Barbershop` com `FOR NO KEY UPDATE` e depois todos os vínculos `BarbershopMember` da barbearia com `FOR UPDATE ... ORDER BY "id"` (`lockAllBarbershopMembersForUpdate`, `app/_lib/lock-barbershop-members.ts`); só então confere sobreposição, horário da semana e reservas, e grava. O vínculo `FOR UPDATE` serializa com o `createBooking`, que já trava o vínculo do barbeiro assim (ADR 0032); a barbearia `FOR NO KEY UPDATE` serializa duas criações de fechamento da mesma barbearia (sobreposição) e também o `UPDATE` de `updatePanelBarbershopSettings` (o horário da semana não muda no meio da checagem "reduz o horário").
- **Por que `FOR NO KEY UPDATE` e não `FOR UPDATE` na barbearia:** o insert de `Booking` pega `FOR KEY SHARE` na linha da barbearia pela FK, e `FOR UPDATE` conflita com ele. O `createBooking` segura o vínculo e então insere a reserva; o fechamento seguraria a barbearia e esperaria o vínculo: ciclo e deadlock. `FOR NO KEY UPDATE` não conflita com `FOR KEY SHARE`, então a única aresta entre os dois é o vínculo e não há ciclo. O caminho novo (barbearia → vínculos) não inverte serviço → vínculo → tokens → `User` (ADR 0028), porque o fechamento não trava serviço nem `User`; `removeTeamMember`, `updateTeamMemberTakesBookings` e as escritas de serviço pegam só o vínculo e nenhum trava `Barbershop` depois dele.
- **`removePanelClosure`:** só `deleteMany` por `id` e `barbershopId` (remover só libera horários, sem lock nem conferência de reservas); já removido devolve `NOT_FOUND`.
- **Só o OWNER** (`getPanelActionAccess({ ownerOnly: true })` e `barbershopId` do vínculo); códigos `INVALID`, `OUT_OF_RANGE`, `OVERLAPS`, `DAY_ALREADY_CLOSED`, `NOT_REDUCING`, `HAS_BOOKINGS` e `NOT_FOUND`, além de `UNAUTHENTICATED` e `FORBIDDEN`.
- **`buildAgendaHref` sai de `get-panel-agenda.ts` para `app/_lib/panel-agenda.ts`** (função pura, sem import de servidor), para a action de fechamento montar o link da Agenda com a mesma função do ADR 0038.

### Entregue na etapa 1 (tabela, fonte única e actions)

Tabela e migration, `getEffectiveDayHours` e os helpers de `@db.Date`, `app/_lib/barbershop-closures.ts` (`findClosureForDay`, `findClosuresInRange`, `toPanelClosureItem`), `app/_constants/closures.ts`, zod (`panel-closure-schemas.ts`), as actions `createPanelClosure` e `removePanelClosure`, `getPanelClosures` (só OWNER; `endDay >= hoje`, em ordem de início) e o `qa:session --reset` apagando os fechamentos da Barbearia QA. **Ainda sem efeito nesta etapa:** a aba Fechados continuava "Em breve", e o `createBooking`, o `getBookings`, o calendário, a Agenda e o Dashboard ainda não leem os fechamentos (etapas 2 a 4).

### Entregue na etapa 2 (aba Fechados)

- **Interface:** a aba Fechados deixa de ser "Em breve" (o `PanelBarbershopSoonCard` foi removido, sem outro consumidor) e passa a ter a lista (dia, título, detalhe, selo "Fechado" ou "Parcial", lixeira), o Sheet "Adicionar fechamento" (título, tipo, calendário de hoje a hoje + 365, horário especial) e o diálogo de remoção, todos fora do "Salvar alterações" (a barra inferior da aba tem só "Ver como cliente"; o submit do Sheet é isolado do form da tela por `stopPropagation`).
- **Códigos da action:** `OVERLAPS`, `OUT_OF_RANGE` e `DAY_ALREADY_CLOSED` vão para o campo de dias, `NOT_REDUCING` para "Abre às", `HAS_BOOKINGS` para um bloco com as reservas e o link "Ver na Agenda" em nova aba, e os demais para toast.
- **Contorno do `Calendar` do shadcn:** os componentes internos dele são recriados a cada render do pai, e um re-render entre o mousedown e o click (o blur do Título com `mode: "onTouched"`) descartava o primeiro toque. O `PanelClosureDaysPicker` é um `memo` com props primitivas e callback estável, sem mexer em `ui/calendar.tsx` (que fica como o shadcn gera). A correção de fundo (subir os `components` para o módulo, o que exige exceção à regra de `ui/`, ou `memo` em cada uso) ficou na issue #23; o calendário de reserva do cliente tem o mesmo risco, latente e não observado.
- **Foco do diálogo de remoção:** "Voltar", Esc ou falha devolvem o foco à lixeira de origem; sucesso ou `NOT_FOUND`, a "Adicionar". Sugestão do reviewer não aplicada: o diálogo altera o ref recebido da lista, e uma alternativa seria `onClose(removed: boolean)` com a lista escolhendo o alvo.

### Entregue na etapa 3 (aplicação no servidor)

- **`createBooking`:** a leitura do horário do dia e do fechamento (`findClosureForDay(tx, ...)`) foi para **depois** do `FOR UPDATE` do vínculo e da elegibilidade, para um fechamento criado em paralelo (que trava todos os vínculos) se serializar com a reserva. A ordem dos códigos muda: `BARBER_UNAVAILABLE` pode sair antes de `OUTSIDE_SCHEDULE`. Código novo `CLOSED_DAY` ("A barbearia está fechada neste dia.") para dia inteiro fechado; fora do horário especial continua `OUTSIDE_SCHEDULE`.
- **`getBookings`, Agenda e Dashboard** usam `getEffectiveDayHours` (horário efetivo); `getBookings` devolve `closed: true` em dia inteiro fechado por data. **`getClosureEffect`** (`barbershop-closures.ts`) é a fonte única do efeito (`FULL`, `PARTIAL`, `NONE`), usada por `toPanelClosureItem` e pela Agenda. `getBarbershopClosedDays` entrega ao `ServiceItem` as datas dos dias inteiros fechados na janela (a tela ainda não as usa). Os DTOs ganham `PanelAgenda.closureLabel` e `PanelDashboard.status.closureTitle` (exibição na etapa 4).
- **Sugestões do reviewer não aplicadas:** o Dashboard esconde o título quando a semana já fecha o dia e há fechamento parcial, enquanto a Agenda mostra "Fechada — <título>" (poderia usar `getClosureEffect(...).kind !== "NONE"`, caso raro); o `selectedClosure &&` da Agenda é redundante (só estreita o tipo); `closedDays` é opcional no `ServiceItem` e deve virar obrigatório quando for usado.

### Entregue na etapa 4 (exibição)

- **Calendário do cliente:** `closedDays` passa a ser obrigatório no `ServiceItem`; os dias inteiros fechados por data entram no `disabled` do `Calendar`, sem dica de texto (decisão do usuário: o sheet não avisa que a barbearia está fechada nesses dias). O horário especial não desabilita o dia. `CLOSED_DAY` entra em `RELOAD_TIMES_CODES` com `router.refresh()`.
- **Painel:** a Agenda mostra o `closureLabel` abaixo do horário do dia e o Dashboard mostra "Fechada hoje — <título>" ou "Horário especial hoje — <título>" no card de status.
- **Sugestões do reviewer não aplicadas:** `closedDates` cria `Date`s novos a cada render (custo desprezível; `useMemo` só se o problema de remontagem do `Calendar`, issue #23, for tratado na raiz); depois do `router.refresh()` por `CLOSED_DAY` o dia escolhido continua selecionado, mas desabilitado, o que é o esperado.

## Alternativas consideradas

- `FOR UPDATE` na barbearia: descartado (deadlock com o `FOR KEY SHARE` do insert de `Booking`).
- `FOR SHARE` nos vínculos em vez de `FOR UPDATE` (sugestão do reviewer da etapa 1): também serializaria com o `FOR UPDATE` do `createBooking` e bloquearia menos, porque deixaria de esperar o `updatePanelService`, o `createPanelService` (`FOR SHARE`) e os inserts de `BarberService` (`FOR KEY SHARE`). Ficou `FOR UPDATE` por seguir o plano; trocar é uma mudança de uma linha em `lockAllBarbershopMembersForUpdate`, a avaliar se houver contenção.
- Bloquear também as reservas já iniciadas: descartado (não há como cancelá-las pela Agenda).
- `CHECK` no SQL para `startDay <= endDay`: descartado (drift no CI; o zod e a action validam).

## Consequências

- O fechamento vale no servidor (etapa 3) e aparece no calendário do cliente, na Agenda e no Dashboard (etapa 4); a entrega 7b está completa.
- A leitura do horário do dia e do fechamento no `createBooking` vai para depois do lock do vínculo na etapa 3, e a ordem dos códigos de retorno muda lá.
- Regras de negócio: RN-PA-111 (etapa 1), RN-PA-112 a 115 (etapa 2), RN-DI-17 e RN-PA-116 (etapa 3), RN-PA-117 e as revisões de RN-DI-02, RN-DI-14 e RN-AG-18 (etapa 4); RN-DI-17 e as revisões de RN-DI-01, RN-DI-02, RN-DI-06 e RN-DI-14 entram com a aplicação na reserva (etapa 3).
