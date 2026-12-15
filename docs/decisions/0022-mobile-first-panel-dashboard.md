# 0022 — Painel mobile first: dashboard com abas, áreas de scroll e gráficos em CSS

- Status: aceita (parcialmente substituída por [0031](0031-panel-dashboard-full-height.md): as áreas de scroll de 3,5 cards de altura fixa viraram altura cheia)
- Data: 2026-12-09

## Contexto

O painel da barbearia é usado principalmente no celular (390 px). O dashboard precisa mostrar status, métricas, agendamentos do dia, semana e ranking de serviços sem uma página longa, e sem trazer biblioteca de gráficos para 7 barras. O layout desktop só é adaptado antes do deploy; por ora a coluna central (`max-w-md`) não pode quebrar em 1440 px.

## Decisão

- **Abas:** `Tabs` do shadcn (Radix) com "Agendamentos", "Semana" e "Serviços"; aba inicial "Agendamentos"; estado só no cliente, sem URL.
- **Áreas de scroll próprio** (Agendamentos e Serviços): a altura mostra 3,5 cards, para sugerir que há mais. Cada área define `--item-h` e `--item-gap` e usa `max-h-[calc(var(--item-h)*3.5+var(--item-gap)*3)]`, com `overflow-y-auto` e `overscroll-contain` (o fim da lista não rola a página). A barra de rolagem some pelo utilitário `scrollbar-none` (`@utility` em `app/globals.css`).
- **Acessibilidade das áreas:** a região rolável tem `role="region"`, `aria-label` e `tabIndex={0}` (alcançável por teclado); o `TabsContent` leva `tabIndex={-1}`, para o foco não parar duas vezes.
- **Gráficos em CSS, sem biblioteca:** barras em `div` com altura/largura proporcional (Semana e ranking), com texto acessível por barra. `recharts` (shadcn chart) foi descartado: pesado, só cliente, para 7 barras e uma lista.
- **Contrato `PanelDashboard`** (`app/_lib/panel-dashboard.ts`, sem imports de servidor): só `string`, `number` e `boolean`, em seções independentes (`header`, `status`, `metrics`, `upcoming`, `week`, `serviceRanking`); métricas como lista extensível de `PanelMetric`. Preço sai como `number` (nunca `Decimal`) e do cliente só o nome.
- **Cálculo no servidor, em Brasília:** `getPanelDashboard()` calcula dia, hora, semana, mês e status com os helpers de `app/_lib/booking-schedule.ts`; o resultado não depende do fuso do navegador nem do servidor.
- **Desktop:** adaptado em entrega própria, antes do deploy.

## Consequências

- Sem dependência nova nem `useEffect` no painel.
- Mudar a altura dos cards exige ajustar `--item-h` na área correspondente; o 3,5 cards é preservado pela fórmula.
- Gráficos mais ricos (eixos, tooltips) exigiriam reavaliar uma biblioteca.
- Novas métricas entram como novos `PanelMetric`, sem mudar os componentes.

## Alternativas consideradas

- shadcn chart / `recharts`: descartado pelo peso e por ser só cliente.
- Altura fixa em `px` ou paginação nas listas: não garante o corte do 4º card nem se adapta ao conteúdo.
- Abas na URL (`searchParams`): estado simples demais para justificar navegação e revalidação.
