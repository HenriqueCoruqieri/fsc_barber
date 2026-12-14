# 0017 — Busca ao vivo na home por `searchParams` e `router.replace`

- Status: aceita (parcialmente substituída por [0029](0029-live-search-on-barbershops.md): a busca ao vivo também existe em `/barbershops`)
- Data: 2026-12-04

## Contexto

O usuário quer ver os resultados da busca na própria home enquanto digita, sem perder foco nem teclado no mobile. Aplica o [ADR 0003](0003-avoid-useeffect-and-interface-props.md) (evitar `useEffect`); não o contradiz. Regras em [`business-rules/search.md`](../business-rules/search.md) (RN-BU-01).

## Decisão

- **A busca ao vivo acontece na home.** `/barbershops` fica como destino do submit (Enter ou lupa), sem busca ao vivo. A home lê `searchParams.title` e o `Search` faz `router.replace('/?title=<termo>')` (ou `/` com o campo vazio). A consulta roda no servidor (`app/_data/search-barbershops.ts`) e os resultados substituem as demais seções. `replace` evita uma entrada de histórico por tecla.
- **Debounce no event handler, sem `useEffect`.** `useDebouncedCallback` (`app/_hooks/use-debounced-callback.ts`) guarda o timer em `useRef` e devolve `schedule`, `cancel` e `cleanupRef`. O `cleanupRef` é um callback ref estável ligado ao `<form>`, e a função que ele devolve (cleanup de ref do React 19) cancela o timer ao desmontar, evitando navegação "fantasma" depois de sair da home.
- **`Search` é um input controlado, sem react-hook-form nem zod.** Ele só monta a query string; a validação e a normalização (`trim`, primeiro item de array) ficam na página servidor, que é quem recebe a entrada. zod continua obrigatório para entrada que chega ao servidor por action.
- **Sincronização com o servidor durante a renderização:** `if (!isPending && defaultValue !== appliedValue) { cancel(); setValue(defaultValue); setAppliedValue(defaultValue) }` (`app/_components/search.tsx:39-43`). Cobre logo, "Inicio", voltar e avançar do navegador. É intencional e idempotente (depois do ajuste, `appliedValue` é igual a `defaultValue`), e o `cancel()` impede que um debounce pendente reaplique um termo antigo.
- **Todas as navegações do campo passam por `startTransition`** (live, vazio e submit), então `isPending` cobre todas e o campo só é ressincronizado quando nenhuma está em andamento.
- **O spinner (lupa vira `Loader2Icon`) também aparece no submit**, pela mesma razão.
- Valor inicial por prop do servidor (`defaultValue={title}`), sem `useSearchParams` (que exigiria `Suspense` no build) e sem `key` (que remontaria o input e perderia o foco). O `Search` fica sempre na mesma posição da árvore da home.

## Alternativas consideradas

- **Server action chamada do handler:** é para mutações, roda em fila e contraria a separação leitura em `app/_data/`, escrita em `app/_actions/`; também exigiria estado cliente para a lista.
- **Busca ao vivo em `/barbershops`:** navegar da home desmontava o input e o foco se perdia.
- **`push` em vez de `replace`:** poluiria o histórico com um termo por pausa de digitação.
- **Debounce em `useEffect`:** vai contra o ADR 0003.
- **react-hook-form + zod no `Search`:** sem valor aqui, pois nada é enviado a uma action.

## Consequências

- Cada busca renderiza a home de novo no servidor; com termo, a home não consulta agendamentos, recomendados nem populares.
- Digitar na home remove outros parâmetros da URL (ex.: `authError`), e o alerta some.
- A convenção de debounce passa a valer para todo o projeto (`rules.md`, seção 3).
