# 0038 — Agenda e Dashboard por barbeiro (escopo por papel)

- Status: aceita (parcial: só a Agenda foi entregue, etapas 1 e 2 de `panel-barber-scope`; faltam as do Dashboard)
- Data: 2026-12-23

## Contexto

Até aqui o `OWNER` e o `BARBER` viam a mesma Agenda, com todas as reservas da barbearia (RN-PA-39). A entrega 6 do roadmap `barber-schedule` dá a cada papel o seu recorte: o OWNER filtra por barbeiro e o BARBER vê só a própria agenda. Esta decisão **complementa** os ADRs [0019](0019-panel-access-authorization.md) (autorização no banco), [0022](0022-mobile-first-panel-dashboard.md) (contrato serializável), [0023](0023-panel-agenda.md) (Agenda), [0028](0028-booking-per-barber.md) (dados de barbeiro expostos) e [0031](0031-panel-dashboard-full-height.md), sem substituí-los.

## Decisão

Entregue na etapa 1 (Agenda escopada):

- **Escopo por papel aplicado no servidor,** sempre pelo papel do banco (`getPanelAccess()`), nunca por `panelRole`. O BARBER ganha `barberId: access.userId` direto no `where` da consulta (não em memória) e `?barber=` é ignorado; o OWNER vê todas as reservas e pode filtrar.
- **`PanelAccess` ganha `userId` e `memberId`** (`app/_data/get-panel-access.ts`; o `memberId` vem do `select` do vínculo). Mudança aditiva: `getPanelActionAccess`, `requirePanelMember` e `requireOwner` não mudam de comportamento, e o DTO de `getPanelShell` continua montado campo a campo (os ids não vazam).
- **O id do chip é o `userId` do barbeiro** (o mesmo valor de `Booking.barberId`), não o id do `BarbershopMember`: filtrar não exige join. A URL é `?barber=<userId>`.
- **Filtro validado contra a lista do dia, sem erro:** o valor passa por zod (`z.string().min(1).max(100)`) e precisa pertencer aos candidatos do dia (elegíveis por `bookableBarberWhere(barbershopId)` mais os barbeiros das reservas do dia, mesmo os não elegíveis hoje). Valor ausente, inválido ou de outra barbearia vira "Todos", sem erro nem redirect. A mesma consulta de reservas alimenta chips e lista; o filtro é em memória.
- **Navegação com `href` prontos no DTO:** `buildAgendaHref` (`URLSearchParams` com `day` e, se ativo, `barber`) monta no servidor os links de dias, semanas e chips; o cliente não monta URL. O contrato `PanelAgenda` ganhou `title` ("Minha agenda" para o BARBER), `chips`, `allBarbersHref`, `selectedBarberId` e `emptyLabel`, e trocou `previousWeekDay`/`nextWeekDay` por `previousWeekHref`/`nextWeekHref`; continua só string, number, boolean e null. Dados de barbeiro expostos ao cliente: só id, nome, imagem e iniciais (ADR 0028).
- `canCancel` não muda: só o OWNER, só reserva futura.

Entregue na etapa 2 (chips na Agenda do OWNER):

- **Chips como links:** `PanelAgendaBarberChips` é uma `nav` com `aria-label="Filtrar por barbeiro"` e uma lista de `Link` ("Todos" e um por barbeiro), com `aria-current="page"` no ativo (é navegação, não `aria-pressed`). Não leva `role="region"` nem `tabIndex`, porque o wrapper rolável tem filhos focáveis (regra do `rules.md`; o plano previa `region`, e a spec do UI Designer divergiu por isso). É Client Component só porque o chip ativo usa o callback ref `scrollInlineIntoViewOnMount`, sem estado nem efeito.
- **Layout:** faixa horizontal no topo `shrink-0` do header, entre a semana e o resumo, só com `chips.length > 0` (o BARBER não a vê); o resumo é uma live region (`aria-live="polite"`) para anunciar a nova contagem; a `key` da área rolável da lista inclui o barbeiro selecionado, e trocar de chip volta a lista ao topo (ADR 0023).

Previsto para as etapas seguintes e **ainda não implementado** (este ADR será completado): o Dashboard do BARBER com dados próprios e "Serviços que realizo", e o `nextFreeBarbersLabel` no contrato `PanelDashboard`.

## Alternativas consideradas

- Id do `BarbershopMember` no chip: descartado, exigiria join a mais para filtrar `Booking.barberId`.
- Filtrar por consulta separada por barbeiro: descartado, a mesma consulta já alimenta chips e lista.
- Erro ou redirect para `?barber=` inválido: descartado; cai em "Todos".
- Autorizar o escopo por `panelRole` da sessão: descartado (ADR 0019).

## Consequências

- O BARBER deixa de ver as reservas dos colegas na Agenda (RN-PA-107); o Dashboard ainda mostra os dados da barbearia toda até a etapa do Dashboard.
- Regras: RN-PA-105 a 107 (e RN-PA-39 revisada) em [`docs/business-rules/panel.md`](../business-rules/panel.md).
