# 0013 — Tokens de verificação e redefinição na `VerificationToken`

- Status: aceita
- Data: 2026-11-30

## Contexto

Os links de verificação de e-mail e de redefinição de senha precisam de tokens seguros, de uso único, com validade curta e limite de pedidos. A tabela `verification_tokens` do NextAuth já existia (0 linhas) e permitiu evitar uma tabela nova.

## Decisão

Implementado em `app/_lib/auth-tokens.ts`:

- **Armazenamento:** `identifier` = `verify:<email>` ou `reset:<email>` (e-mail com `trim` e minúsculas). O token tem 32 bytes de `crypto.randomBytes` em base64url (43 caracteres) e vai só no link; o banco guarda apenas `sha256(token)` em hex (64 caracteres) na coluna `token`. A busca é pelo hash no `where`.
- **Validade:** 24 h para verificação e 1 h para redefinição (`app/_constants/auth.ts`, `AUTH_TOKEN_TTL_MS`).
- **Uso único sem apagar:** `consumeAuthToken` acha o token válido e faz `updateMany` com `expires = new Date(0)` condicionado a `expires > now`; só vale se `count === 1`. O valor fixo `1970` (e não o `now` da chamada) faz o Postgres, ao reavaliar o `WHERE` de um update concorrente, ver a linha já invalidada: de dois cliques simultâneos só um vence.
- **Pedido novo invalida os anteriores:** `createAuthToken` expira (`expires = new Date(0)`) os tokens ainda válidos do mesmo `identifier` antes de criar o novo. Os tokens são expirados, não apagados, para manter o histórico do rate limit; só são apagados os do mesmo `identifier` com `expires < now` e `created_at` anterior a 1 h.
- **Rate limit no banco**, por `identifier` (e-mail e tipo), pela coluna `created_at`: no máximo 1 pedido a cada 60 s e 5 por hora (`AUTH_TOKEN_RATE_LIMIT`). Acima disso `createAuthToken` devolve `{ rateLimited: true }`. Corrida aceita: dois pedidos simultâneos podem passar, no pior caso 1 e-mail a mais.
- **Schema:** `VerificationToken.createdAt` (`created_at`, default `now()`) e `@@index([token])`; `User.passwordChangedAt DateTime?` (usada nas etapas seguintes). Migration `20261201120000_add_email_verification_and_password_reset`.
- **Links:** `buildAuthLink(path, token)` usa `NEXTAUTH_URL` (sem barra final); sem ela, usa `http://localhost:3000` fora de produção e **lança** em produção.
- `findValidAuthToken` é só leitura (para as páginas validarem o link sem gastar o token).

## Alternativas consideradas

- Tabela própria `AuthToken` com `userId` e `usedAt`: mais explícita, mas cria tabela nova e foge da premissa de reaproveitar a `VerificationToken`.
- Token em claro no banco: descartada; um vazamento do banco daria links válidos.
- Apagar o token ao consumir: descartada, perderia o histórico do rate limit.
- Rate limit com biblioteca ou por IP: fora de escopo (risco aceito no ADR 0008).

## Consequências

- `verification_tokens.token` continua sendo coluna de credencial: nunca é consultada (é o hash, mas segue proibida no `rules.md`). Conferências no banco usam `identifier`, `expires`, `created_at` e testes de formato (`length(token) = 64`).
- Quem chama `buildAuthLink` em produção precisa tratar o `throw` (as actions não lançam, ADR 0011).
- Tokens consumidos ou invalidados ficam com `expires = 1970-01-01` até a limpeza.
