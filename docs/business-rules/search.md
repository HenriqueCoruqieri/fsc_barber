# Busca de barbearias

## RN-BU-01 — Busca de barbearias

- **Escopo da consulta:** `title` filtra por `Barbershop.name` (contém, sem diferenciar maiúsculas de minúsculas); `service` (atalhos de categoria, só em `/barbershops`) filtra pelos nomes dos serviços. Os dois são combinados com `OR`; sem termo, lista todas (`app/_data/search-barbershops.ts:12-41`).
- **Só serviços ativos:** o filtro por `service` usa `services.some` com `active: true`, então uma barbearia que só tem o serviço procurado inativo não é encontrada; a busca por título não muda (`app/_data/search-barbershops.ts:25-35`).
- **Só por nome na busca digitada:** o texto do campo vira `title`; não busca em nomes de serviços (`app/_components/search.tsx:28,57`).
- **Normalização no servidor:** `title` (array vira o primeiro item) passa por `trim` na página (`app/(client)/page.tsx:28-29,34`; `app/(client)/barbershops/page.tsx:14-19`).
- **Busca ao vivo na home:** digitar agenda a busca com debounce de 300 ms (`app/_components/search.tsx:10,34-37,45-48`); ao disparar, faz `router.replace` para `/?title=<termo>` com `scroll: false` (`app/_components/search.tsx:23-32`). Não há navegação se o termo (após `trim`) for igual ao último aplicado (`app/_components/search.tsx:25`).
- **Resultados na home:** com `title`, a home mostra só o bloco de resultados e a contagem (`app/(client)/page.tsx:37,70,73-75`); atalhos, banner, agendamentos, recomendados e populares não aparecem e suas consultas não rodam (`app/(client)/page.tsx:38-48,77`). Saudação, data, alertas e o campo continuam.
- **Campo vazio ou só espaços:** após o debounce, `replace` para `/` e as seções normais voltam (`app/_components/search.tsx:28`).
- **Enter ou lupa:** cancelam o debounce pendente e levam a `/barbershops?title=<termo>` com `router.push`; campo vazio ou só espaços não navega (`app/_components/search.tsx:50-59`). Em `/barbershops` não há busca ao vivo, só o submit (`app/(client)/barbershops/page.tsx:26`; `liveSearch` só é passado na home, `app/(client)/page.tsx:69`).
- **Spinner:** a lupa vira `Loader2Icon` com `animate-spin` enquanto a transição está pendente, na busca ao vivo e no submit, pois todas as navegações do campo rodam em `startTransition` (`app/_components/search.tsx:27,56,78-86`).
- **Logo e "Inicio" durante a busca:** levam a `/`, e o campo se esvazia pela sincronização com o `defaultValue` vindo do servidor (`app/_components/search.tsx:39-43`).
- **Voltar e avançar:** como a URL guarda o termo, o campo e os resultados acompanham o histórico do navegador pela mesma sincronização (`app/_components/search.tsx:39-43`).
- **Acessibilidade:** o `<p role="status" aria-live="polite">` fica sempre no DOM (vazio sem termo) com "1 barbearia encontrada", "N barbearias encontradas" ou "Nenhuma barbearia encontrada" (`app/_components/search-results-status.tsx`; uso em `app/(client)/page.tsx:70` e `app/(client)/barbershops/page.tsx:27`).
- Decisão: [ADR 0017](../decisions/0017-live-search-on-home.md).
