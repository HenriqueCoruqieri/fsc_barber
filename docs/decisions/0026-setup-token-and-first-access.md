# 0026 — Token `setup` e primeiro acesso por convite

- Status: aceita
- Data: 2026-12-10

## Contexto

O OWNER convida um barbeiro pelo e-mail, e a pessoa ainda não tem senha. Ela precisa definir a senha e entrar, sem que o convite abra caminho para tomar uma conta já usada. Os tokens existentes não servem: o `reset` só vale para quem já tem senha, e o login Google não vincula a uma conta criada por convite (`OAuthAccountNotLinked`). Complementa o [ADR 0013](0013-auth-tokens-in-verification-token.md).

## Decisão

- **Novo tipo `setup`** na `VerificationToken`, no mesmo modelo do 0013 (hash SHA-256, uso único, `identifier` `setup:<email>`), com TTL de **5 dias** (`AUTH_TOKEN_TYPES.SETUP`, `AUTH_TOKEN_TTL_MS.setup` em `app/_constants/auth.ts`) e o link `/set-password` em `LINK_PATHS` (`app/_lib/auth-emails.ts`). O rate limit por e-mail e tipo (RN-AU-12) vale também para ele. Um envio novo expira os `setup:` anteriores do mesmo e-mail.
- **GET só lê, consumo no submit:** `/set-password?token=` valida o token sem consumi-lo (`getSetupInvite`, com busca do e-mail do usuário sem diferenciar maiúsculas) e mostra o e-mail e a barbearia; o token só é consumido na action `setInitialPassword`. Evita que prefetch ou scanners de e-mail invalidem o convite.
- **Só para conta sem senha e sem `Account`:** na mesma transação do consumo, a action trava o `User` (`SELECT "id" FROM "User" WHERE lower("email") = $1 AND "password" IS NULL FOR UPDATE`, via `tx.$queryRaw` em template) e exige zero `Account`. Quem já tem senha ou login Google nunca tem a senha trocada por um convite (`INVALID_TOKEN`).
- **Efeitos ao definir a senha:** grava o bcrypt (custo 10), `emailVerified` (o convite chegou ao e-mail, então ele fica verificado; mantém o valor se já existir), `passwordChangedAt` (revoga sessões anteriores, ADR 0014) e revoga os outros `setup:` do e-mail (`revokeAuthTokens`, exportado de `app/_lib/auth-tokens.ts`). A action não lança: devolve `{ success: true }` ou `{ error, code? }`.
- **Login automático:** depois do sucesso o formulário chama `signIn("credentials", { redirect: false })` e vai para `/post-login?next=/` (o membro cai em `/panel`). Se o login falhar, mostra "Senha definida. Faça login." e abre o dialog de login; `/set-password` está em `AUTH_TOKEN_PATHS`, então o `next` é `/`.
- **Cliente que já tem conta não recebe `setup`:** é vinculado na hora e recebe só um e-mail informativo (ver [ADR 0027](0027-panel-team.md)).

## Consequências

- Convite pendente é um `User` sem senha e sem `Account`: o cadastro normal e o "Esqueci minha senha" não o aproveitam (a pessoa recebe "e-mail em uso"); o caminho é o link do convite ou o reenvio pelo administrador (risco aceito, issue #14).
- O link e o token nunca vão para o log (RN-AU-17); a página usa `referrer: no-referrer` e `noindex`.
- Lição de QA: SQL cru (`$queryRaw`) usa os nomes **reais** das colunas (`@map`, ex.: `email_verifield`), não os campos do Prisma; `User.email` e `User.password` não têm `@map`.

## Alternativas consideradas

- Reutilizar o token `reset`: exige conta com senha, e o fluxo ignora contas sem senha de propósito.
- Convite por login Google: `OAuthAccountNotLinked` quando o `User` já existe sem `Account`.
- Consumir o token já no GET: invalidaria o convite com prefetch e scanners de e-mail.
- Pedir verificação de e-mail depois da senha: redundante, o convite já prova a posse do e-mail.
