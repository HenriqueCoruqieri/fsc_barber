# 0029 — Busca ao vivo também em `/barbershops`

- Status: aceita
- Data: 2026-12-14
- Substitui parcialmente o [0017](0017-live-search-on-home.md), no ponto em que a busca ao vivo ficava restrita à home.

## Contexto

Donos e barbeiros entram pelo "Ver app do cliente", que abre `/barbershops` e não a home. Sem busca ao vivo ali, eles só encontravam barbearias por Enter ou lupa. O motivo do 0017 para manter `/barbershops` fora da busca ao vivo (navegar da home desmontava o input e o foco se perdia) não vale quando o campo já está em `/barbershops`: o `replace` na mesma rota mantém o input montado.

## Decisão

- **`Search` recebe `liveSearchPath` (`"/" | "/barbershops"`).** A prop define a rota onde a busca ao vivo acontece (`app/_components/search.tsx:12-15`); a home passa `"/"` e `/barbershops` passa `"/barbershops"` (`app/(client)/page.tsx:74`; `app/(client)/barbershops/page.tsx:26`).
- **Debounce de 300 ms** (`SEARCH_DEBOUNCE_MS`) com `useDebouncedCallback`, aplicado com `router.replace(..., { scroll: false })` dentro de `startTransition` (`app/_components/search.tsx:10,23-40`). Continua sem `useEffect` (ADR 0003 e 0017).
- **Parâmetro `service`:** digitar um termo remove o `service`, porque a URL passa a ter só `title` (na consulta, `title` e `service` são combinados com `OR`; manter os dois misturaria o filtro do atalho com o nome digitado). Campo vazio **mantém** o `service` atual: se o termo aplicado não muda (ex.: abriu por `?service=Barba`, o campo começa vazio e o termo aplicado é `""`), não há navegação. Só uma busca digitada e depois apagada leva a `/barbershops` sem parâmetros (`app/_components/search.tsx:23-35`). O "Voltar" não recupera o `?service=`, porque o `replace` troca a entrada do histórico (aceito).
- **Enter em `/barbershops`:** cancela o debounce pendente e aplica a busca na hora, com `replace` (`app/_components/search.tsx:53-59`).
- **Enter na home:** continua cancelando o debounce e fazendo `router.push` para `/barbershops?title=<termo>`, sem navegar com campo vazio (`app/_components/search.tsx:60-66`).

## Consequências

- Cada busca em `/barbershops` renderiza a página de novo no servidor, como na home.
- O 0017 segue valendo para o restante (input controlado, debounce no handler, sincronização com o servidor durante a renderização, spinner).
- Atalhos de serviço (`?service=`) continuam funcionando ao abrir a página.
