# 0031 — Dashboard do painel em altura cheia

- Status: aceita
- Data: 2026-12-15
- Substitui parcialmente o [0022](0022-mobile-first-panel-dashboard.md), no ponto das áreas de scroll de 3,5 cards de altura fixa. O resto do 0022 (abas, `scrollbar-none`, gráficos em CSS, contrato `PanelDashboard`) continua valendo.

## Contexto

O dashboard (`/panel`) usava listas com `max-h-[calc(var(--item-h)*3.5+var(--item-gap)*3)]` e cards de altura fixa (`--item-h`). Ao ganhar a linha "Barbeiro: <nome>" o card passou a cortar o conteúdo, e a página inteira rolava, deixando "Ver agenda completa" fora da tela. A Agenda já seguia o padrão de tela de altura cheia do [ADR 0023](0023-panel-agenda.md); o dashboard não.

## Decisão

- **Tela de altura cheia (ADR 0023):** o wrapper de `app/panel/page.tsx` ocupa `h-[calc(100dvh-var(--panel-header-height))]` com `flex flex-col`, o topo (saudação, status, métricas) é `shrink-0` e o `PanelDashboardTabs` fica com o resto (`app/panel/page.tsx:14-44`).
- **Áreas ocupam o resto da tela:** `Tabs` com `flex-1`, cada `TabsContent` com `flex min-h-0 flex-col data-[state=inactive]:hidden` e a região rolável da aba Agendamentos com `min-h-32 flex-1 overflow-y-auto` (`scrollbar-none`, `overscroll-contain`, `role="region"`, `aria-label`, `tabIndex={0}`). O botão "Ver agenda completa" fica fora da área rolável, `shrink-0`, sempre visível (`app/_components/panel-dashboard-tabs.tsx:26-30,39-74`). A fórmula de 3,5 cards, `--item-h` e `--item-gap` deixam de existir.
- **Cards com altura natural:** o `li` é `shrink-0` e o card não tem `h-full`; a coluna esquerda usa `gap-1` e o serviço `leading-5`, sem `justify-center` (`app/_components/panel-upcoming-booking-item.tsx:20-40`). Cada card mede 112 px (QA).
- **`min-h-64` no `Tabs` (diverge do plano, que previa `min-h-0`):** o piso de 256 px é a soma da lista de abas (36), gap (12), título (28), lista mínima (128) e botão com gap (44), mais folga (spec do UI Designer). Com `min-h-0` o `Tabs` encolheria abaixo do conteúdo e o scroll do wrapper não seria acionado com confiabilidade; com o piso, em telas baixas o conteúdo não é comprimido e o wrapper rola.
- **Válvula para telas baixas:** o wrapper da página usa `overflow-y-auto` (`scrollbar-none`, `overscroll-contain`) em vez de `overflow-hidden` como a Agenda. Assim, em telas baixas o botão "Ver agenda completa" continua alcançável pela rolagem do wrapper; o documento nunca rola.
- **Exceção ao padrão de área rolável:** o wrapper rolável da página **não** leva `role="region"`, `aria-label` nem `tabIndex={0}`, porque contém filhos focáveis (links, abas e a região da lista); um foco extra no contêiner geraria foco duplo e anunciaria uma região redundante (sugestão do reviewer). A região da lista de agendamentos mantém o padrão completo.

Medidas reais do QA (com `--panel-fixtures`, aba Agendamentos):

| Viewport | Documento | Wrapper | Lista | Botão |
|---|---|---|---|---|
| 390x844 | sem rolar (844/844) | sem rolar; topo cerca de 540 px | 219 px (cerca de 2,5 cards de 112 px; rola por dentro) | inteiro na viewport |
| 1440x900 | sem rolar | sem rolar | 275 px | inteiro na viewport |
| 375x667 | sem rolar | rola (688 > 594) | 136 px (acima do piso de 128) | alcançável pela rolagem do wrapper |

## Alternativas consideradas

- **Manter 3,5 cards e só aumentar `--item-h`:** não resolve o botão fora da tela e volta a quebrar a cada linha nova no card.
- **`overflow-hidden` igual à Agenda:** cortaria o botão em telas baixas, sem forma de alcançá-lo.

## Consequências

- Quantos cards aparecem depende da altura da tela; o último pode ficar cortado pela rolagem, o que é esperado.
- A aba Semana já ocupa o resto da tela (etapa 2: card `flex-1` com piso `min-h-40`, barras em porcentagem da trilha). A aba Serviços também (etapa 3: região `min-h-32 flex-1 overflow-y-auto`, cards de 64 px com `h-16`; medidas do QA com 7 serviços: 263 px em 390x844, 180 px em 375x667 e 319 px em 1440x900). Sem pendências: as três abas seguem o padrão.
- Mudar a altura do header exige alterar só `--panel-header-height` no layout (ADR 0023).
