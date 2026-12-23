# 0040 — Override do peer do nodemailer e `.npmrc` do projeto

- Status: aceita
- Data: 2026-12-23

Complementa o [ADR 0015](0015-configurable-email-provider-resend-or-smtp.md).

## Contexto

O projeto usa `nodemailer` 10.6.1 (ADR 0015) e o `next-auth` 4.24.13 declara `nodemailer` como peer opcional `^7.0.7`. O `npm install` sem `legacy-peer-deps` para em `ERESOLVE`, o que derrubava o deploy na Vercel. Na máquina de desenvolvimento, `legacy-peer-deps=true` escondia o conflito, e o lock não tinha o `@opentelemetry/api`, peer obrigatório de `@better-auth/core` (dependência do pacote `auth`), o que fazia o `npm ci` sem essa opção falhar.

O `next-auth` só usa o `nodemailer` no provider de e-mail (`providers/email`), que o projeto não usa.

## Decisão

- `overrides` no `package.json`, sem mudar nenhuma versão: o `nodemailer` pedido pelo `next-auth` passa a ser o mesmo da raiz (`$nodemailer`).
- `.npmrc` versionado na raiz com `legacy-peer-deps=false`. Ele prevalece sobre a configuração de usuário do npm. Nunca colocar token ou credencial nele.
- `package-lock.json` regenerado a partir do existente, com o npm 11 (`npm install --package-lock-only --ignore-scripts`).

## Alternativas consideradas

- Voltar ao `nodemailer` 7: atende o peer, mas reabre o ADR 0015.
- `legacy-peer-deps=true` no projeto: faz a instalação passar, mas esconde todos os conflitos de peer, inclusive os futuros.

## Consequências

- Conflitos de peer passam a aparecer também na instalação local, e não só no CI e na Vercel. Devem ser resolvidos, sem `--legacy-peer-deps` nem `--force`.
- O override ignora a faixa declarada pelo `next-auth`: a compatibilidade do provider de e-mail dele com o `nodemailer` 10 não foi testada.
- `nodemailer` segue em 10.6.1, em cópia única, e `next-auth` em 4.24.13.
- No lock entraram o `@opentelemetry/api` 1.10.0 e entradas embutidas (`inBundle`) do `@tailwindcss/oxide-wasm32-wasi`; o `picomatch` mudou de posição na árvore e algumas marcações passaram a `devOptional`.
- A correção foi validada em clone limpo no Windows, com npm 11 (instalação, lint, typecheck e build). Depois do push, com a correção (commit `eb7040e`), o CI passou em todos os passos e o deploy de preview da Vercel concluiu; após o merge do PR #20 (`89c8dab`), o CI da `main` passou e o deploy de produção concluiu.

## Quando rever

Quando o `next-auth` aceitar o `nodemailer` 10 (remover o override) ou se o provider de e-mail dele for adotado (conferir a compatibilidade antes).
