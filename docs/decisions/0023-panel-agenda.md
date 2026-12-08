# 0023 — Agenda do painel: tela de altura cheia, `?day=` e rolagem até o "agora"

- Status: aceita (parcial: o cancelamento pelo OWNER será registrado na etapa 4 da entrega `panel-agenda`)
- Data: 2026-12-09

## Contexto

A Agenda mobile do painel (`/panel/agenda`) tem topo fixo (título, semana, resumo) e uma lista de reservas do dia que precisa ocupar o resto da altura, com scroll próprio, sem scroll duplo com o documento. A lista deve abrir rolada até a linha do "agora" sem `useEffect` (ADR 0003).

## Decisão

- **Tela de altura cheia:** o layout do painel define `--panel-header-height` (73px) no wrapper e o `<header>` usa `h-(--panel-header-height) shrink-0`. A página da Agenda tem `h-[calc(100dvh-var(--panel-header-height))]`, `flex flex-col` e `overflow-hidden`; o topo é `shrink-0` e a lista é `flex-1 min-h-0 overflow-y-auto` com o padrão de área rolável do ADR 0022 (`scrollbar-none`, `overscroll-contain`, `role="region"`, `aria-label`, `tabIndex={0}`). O documento não rola; só a lista.
- **Dia pela URL:** `/panel/agenda?day=AAAA-MM-DD`, lido no servidor. Valor ausente, repetido (vale o primeiro), mal formado ou inexistente vira hoje (Brasília), sem redirect. **Sem limite** de navegação para o passado ou o futuro e sem botão "Hoje". Setas levam a `day ± 7`; os dias da faixa são `Link`.
- **`scrollIntoViewOnMount`:** callback ref em `app/_lib/scroll-into-view-on-mount.ts` (`node?.scrollIntoView({ block: "center" })`), irmão de `focusOnMount`, aplicado à linha do "agora". A lista leva `key={day}`, então a troca de dia remonta a área e volta ao topo.
- **Linha do "agora" estática:** o horário é calculado no servidor na renderização; um relógio exigiria `setInterval` com `useEffect`.
- **Contrato serializável** `PanelAgenda` (`app/_lib/panel-agenda.ts`), como no ADR 0022.

## Consequências

- Qualquer tela de altura cheia do painel reutiliza `--panel-header-height`; mudar a altura do header exige alterar só o valor no layout.
- A linha do "agora" só se atualiza ao navegar ou recarregar.
- Navegação sem limite aceita datas arbitrariamente distantes (a consulta é sempre de um único dia).
- A Agenda lê `Booking` e `BarbershopOpeningHour` reais (etapa 2), sempre pelo `barbershopId` do vínculo e sem e-mail do cliente.

## Alternativas consideradas

- Rolar o documento inteiro com topo `sticky`: o header do painel e o topo da Agenda competiriam pelo `sticky` e o scroll de página misturaria com o da lista.
- Altura da lista por `max-h` em `px`: não se adapta a `100dvh` (barra do navegador no celular).
- `useEffect` + `scrollIntoView`: descartado pela regra do projeto; o callback ref cobre o caso.
- Limitar a navegação (ex.: 90 dias): sem ganho, já que o servidor lê só um dia.
- Relógio em tempo real na linha do "agora": exigiria `useEffect`/`setInterval`.
