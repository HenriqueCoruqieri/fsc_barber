# 0020 — Route group `(client)` para as páginas de cliente

- Status: aceita
- Data: 2026-12-08

## Contexto

O `app/layout.tsx` renderizava o `Footer` para todas as rotas. O painel da barbearia (`/panel`) não deve ter rodapé, e a futura Agenda do painel precisará ocupar a altura da tela (`100dvh`). Cada área precisa do próprio layout.

## Decisão

- As páginas de cliente ficam no route group `app/(client)/` (`page.tsx`, `barbershops`, `barbershops/[id]`, `bookings`, `forgot-password`, `reset-password`, `verify-email`), com `app/(client)/layout.tsx` renderizando `children` e o `Footer`.
- O `app/layout.tsx` fica mínimo: `html`, `body`, `AuthProvider` e `Toaster`.
- `app/panel/`, `app/post-login/` e `app/api/` ficam fora do grupo. Uma nova rota de cliente entra em `app/(client)/`.
- Não há grupo `(admin)`: `panel/` já é um segmento de URL com layout próprio. Pode ser criado depois sem mudar URLs.

## Consequências

- As URLs não mudam: o nome do grupo não entra no caminho.
- `revalidatePath` com **padrão de rota** (segundo argumento `"page"`/`"layout"`) precisa incluir o grupo: `revalidatePath("/(client)/barbershops/[id]", "page")` em `app/_actions/verify-email.ts`. Ver `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/revalidatePath.md`. Paths literais (`"/"`, `"/bookings"`) não mudam.
- A página 404 padrão (fora do grupo) fica sem rodapé.
- Imports relativos das páginas movidas ganham um nível (`../../_components/...`).

## Alternativas consideradas

- Wrapper com `usePathname` no root layout para esconder o rodapé no painel: acopla o layout raiz ao painel e vira componente cliente só para isso.
