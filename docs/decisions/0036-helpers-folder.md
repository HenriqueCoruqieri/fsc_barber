# 0036 — Pasta `app/_helpers/` para helpers genéricos

- Status: aceita
- Data: 2026-12-22

## Contexto

`app/_lib/` misturava infraestrutura (prisma, auth, e-mail), regras de domínio (`booking-*`, schemas, contratos do painel) e helpers genéricos sem regra de negócio (`format-duration`, `capitalize`, callback refs). A pergunta sobre onde fica o `format-duration` mostrou que não havia critério para decidir.

## Decisão

- **Nova pasta `app/_helpers/`** para funções e callback refs **genéricos**: sem regra de negócio nem política do projeto, sem import de servidor e sem import de `app/_lib/`. Podem ser usados por cliente e servidor. O `app/_lib/` fica com infraestrutura e domínio.
- **Movidos de `app/_lib/` com `git mv`** (nome e forma de export mantidos): `format-duration.ts` (default `formatDuration`), `capitalize.ts` (default `capitalize`), `focus-on-mount.ts` (`focusOnMount`), `scroll-into-view-on-mount.ts` (`scrollIntoViewOnMount`) e `scroll-inline-into-view-on-mount.ts` (`scrollInlineIntoViewOnMount`).
- **`getPanelInitials` extraído** de `app/_lib/panel-dashboard.ts` para `app/_helpers/get-initials.ts` como `getInitials` (default export), porque é usada também pelo fluxo do cliente (`getBookings`). `panel-dashboard.ts` não a reexporta.
- **Exceções que ficam em `app/_lib/`:**
  - `image-url.ts`: é política de segurança (`ALLOWED_IMAGE_HOSTS`, [ADR 0024](0024-panel-services-catalog.md)), não helper genérico.
  - `utils.ts` (`cn`): é o alias `utils` do `components.json`, e os arquivos de `app/_components/ui/` gerados pelo shadcn não são editados.
- Imports continuam relativos.

## Alternativas consideradas

- Mover `cn` alterando o `components.json` e os arquivos de `ui/`: descartado.
- Mover `image-url`: descartado (política do projeto).
- Extrair de uma vez todas as funções genéricas dentro de arquivos de domínio: descartado; ficou como backlog.

## Consequências

- O `rules.md` indica a pasta e o critério de onde fica um helper.
- ADRs antigos que citam `app/_lib/focus-on-mount.ts` e semelhantes não foram reescritos (registro histórico).
- Backlog: extrair `formatPanelPrice` (`app/_lib/panel-dashboard.ts`), `normalizePanelPhoneDigits`/`formatPanelPhone` (`app/_lib/panel-barbershop-settings.ts`) e `normalizeServiceSearch` (`app/_lib/panel-services.ts`), hoje usadas só pelo painel.

## Adendo (2026-12-23): helpers extraídos

O backlog acima foi feito: `app/_helpers/format-price.ts` (`formatPrice`, default; também no resumo e no card de serviço do cliente, no lugar do `Intl.NumberFormat` inline), `app/_helpers/format-phone.ts` (`normalizePhoneDigits`, `formatPhone` e `isValidPhone`, named) e `app/_helpers/normalize-search.ts` (`normalizeSearch`, default). Os nomes antigos (`formatPanelPrice`, `normalizePanelPhoneDigits`, `formatPanelPhone`, `isValidPanelPhone`, `normalizeServiceSearch`) deixaram de existir, sem reexport; o corpo e o comportamento não mudaram.
