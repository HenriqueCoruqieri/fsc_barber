# 0019 — Autorização do painel: guard no banco, proxy otimista e `/post-login` sanitizado

- Status: aceita
- Data: 2026-12-08

## Contexto

Com os vínculos `BarbershopMember` ([ADR 0018](0018-barbershop-member-roles.md)), é preciso decidir quem entra em `/panel`, onde isso é verificado e para onde o usuário vai depois do login. A sessão é JWT ([ADR 0009](0009-jwt-sessions.md)): o token só muda no login, então não serve para autorizar sozinho.

## Decisão

- **Fonte de verdade: o banco.** `getPanelAccess()` (`app/_data/get-panel-access.ts:18-46`, `cache()` + `getSession()`) lê o vínculo a cada requisição e devolve `{ status: "none" }`, ou `{ status: "unverified" | "ok", role, userId, memberId, barbershopId, barbershopName }` (`userId` e `memberId` entraram com o [ADR 0038](0038-panel-agenda-barber-scope.md)). `requirePanelMember()` (`app/_data/get-panel-access.ts:70-74`) redireciona para `/` se o status não for `ok`. Ele é chamado no `app/panel/layout.tsx` **e** em cada página do painel (o layout não cobre navegação parcial nem Server Actions; cada página/action se protege).
- **E-mail verificado:** conta com senha e `emailVerified` nulo fica `unverified` e não entra (mesma regra de RN-AU-10; contas Google são isentas). A checagem usa `count`, sem selecionar o hash.
- **Proxy só otimista.** `proxy.ts` (matcher `/panel/:path*`) usa `getToken` e manda para `/` quem não tem token. Não checa papel nem vínculo: é um filtro barato, nunca a autorização.
- **`panelRole` na sessão só para UI.** O callback `jwt` grava `token.panelRole` a partir do vínculo (`app/_lib/auth.ts:112-136`) e o `session` o expõe em `session.user.panelRole` (`app/_lib/auth.ts:145`), por exemplo para mostrar um link "Painel". Nenhuma autorização lê esse campo. A revogação do ADR 0014 e o fail-open ficam como estavam.
- **`barbershopId` só do vínculo**, via `requirePanelMember()`; nunca do cliente.
- **Redirecionamentos:** a Home redireciona membro `ok` para `/panel` (`app/(client)/page.tsx:38-39`); membro `unverified` permanece na Home com o aviso de verificação. `/post-login?next=` (`app/post-login/page.tsx`) leva membro `ok` a `/panel` e os demais ao `next` sanitizado (ou `/`).
- **Sanitização do `next` (open redirect), em camadas** (`app/post-login/page.tsx:14-34`):
  1. usa só o primeiro valor se `next` vier repetido;
  2. rejeita vazio, caractere de controle (`\u0000-\u001F`, `\u007F`: TAB e quebras de linha são removidos pelo parser de URL e transformariam `/\t/evil.com` em `//evil.com`), valor que não começa com `/`, que começa com `//` ou que contém `\`;
  3. normaliza com `new URL(next, origem fixa)`, resolvendo `.`/`..`, e rejeita se a origem mudar;
  4. **revalida o caminho final** (`pathname + search + hash`): a normalização pode produzir `//` a partir de um valor aceito (`/..//evil.com`, `/a/..//evil.com`), que como `Location` seria protocol-relative; o resultado que começa com `//` ou contém `\` vira `/`.
  Qualquer falha cai em `/`. Foi um bloqueante do reviewer (rodada 2) a revalidação pós-normalização.

## Alternativas consideradas

- Autorizar pelo `panelRole` do JWT: não reflete remoção/troca de vínculo até o token renovar.
- Proteger só no proxy: a documentação do Next (`node_modules/next/dist/docs/01-app/01-getting-started/16-proxy.md` e `02-guides/authentication.md`, seção "Optimistic checks with Proxy") indica o proxy só para checagens otimistas, não como solução completa de autorização. Ele roda em toda rota, inclusive nas prefetched, então consultar o banco ali custaria em cada navegação; a autorização fica perto do dado (layout, página e action), porque o matcher pode não cobrir toda rota e as Server Actions não passam por ele. O proxy vira só pré-filtro.
- Aceitar `next` só com lista de rotas permitidas: mais restritivo, mas exigiria manter a lista; a sanitização por origem fixa cobre qualquer rota interna.

## Consequências

- Tirar ou trocar o vínculo vale na requisição seguinte; `panelRole` pode ficar desatualizado até o próximo login, por isso é só para UI.
- Cada página e action do painel precisa chamar `requirePanelMember()`; esquecer a chamada abre a rota (o reviewer verifica).
- Destinos de redirecionamento vindos do usuário devem passar pela sanitização do `/post-login`.
- Na etapa 2 nada apontava para `/post-login`. Atualização (etapa 3): o login pelo formulário e pelo Google passa sempre por `/post-login?next=<pathname>` (`next=/` nas rotas de `AUTH_TOKEN_PATHS`); a Home continua redirecionando o membro `ok` quando ele abre `/`.
- Cada requisição ao painel faz uma ida ao banco (a leitura é deduplicada por `cache()` dentro da requisição).
