# 0039 — CI com GitHub Actions

- Status: aceita
- Data: 2026-12-23

## Contexto

O projeto não tinha verificação automática fora da máquina de quem desenvolve. Um conflito de dependência (`nodemailer` 10.6.1 contra o peer opcional `^7.0.7` do `next-auth` 4.24.13) derruba o `npm install` na Vercel. Esta decisão **complementa** o [ADR 0005](0005-mcp-based-testing.md): o E2E continua via MCP.

## Decisão

Um workflow do GitHub Actions (`.github/workflows/ci.yml`), disparado em `pull_request` e em push na `main`, com dois jobs independentes (Ubuntu, Node 24). O job `quality` roda:

1. `npm install --dry-run --ignore-scripts`
2. `npm ci`
3. `npm run lint`
4. `npx next typegen` e `npx tsc --noEmit`
5. `npm run build`

O workflow tem só `contents: read`, não persiste as credenciais do checkout e não usa segredos: `DATABASE_URL`, `NEXTAUTH_SECRET` e `NEXTAUTH_URL` têm valores fictícios. A `DATABASE_URL` precisa existir já na instalação, porque o script `prepare` roda `prisma generate`.

### Por que dois passos de instalação

- `npm install --dry-run` resolve as dependências como o `npm install` da Vercel e acusa o conflito de peer opcional entre `nodemailer` e `next-auth` (verificado em cópia, com npm 11.21.3 e `--legacy-peer-deps=false`).
- `npm ci` faz a instalação fiel ao lock, mas não acusa esse conflito, pois confia no lock (conferido por leitura do código do npm 12.2.3).

Por isso o primeiro passo não é redundante e não deve ser removido.

### Job `migrations`

Testa as migrations em um Postgres 16 descartável (service do próprio job), mesma versão principal do Neon, depois de `npm ci`:

1. `npx prisma migrate deploy`: aplica todas as migrations em um banco vazio.
2. `npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --exit-code`: compara o banco resultante com o `schema.prisma`; termina com código 2 se houver diferença.

A `DATABASE_URL` do job aponta para esse banco em `localhost`, com credenciais fictícias. O CI não usa o Neon: é o banco real do projeto, o workflow roda em pull requests ainda não revisados e usá-lo exigiria um segredo no GitHub; além disso, o teste precisa partir de um banco vazio. O job não roda seed nem `qa:session` e não aplica nada no banco real: isso continua sendo passo do usuário. Se uma migration já aplicada falhar no job, ela não se edita (checksum).

Limites:

- Com o banco vazio, o SQL de ajuste de dados das migrations roda sem linhas: o job não prova que ele funciona com dados existentes.
- CHECK, trigger e índice parcial, se adotados, podem não aparecer no `migrate diff`.

## Alternativas consideradas

- Jenkins: exige um servidor próprio para manter.
- Só o build da Vercel: não roda lint nem testa migrations.

## Consequências

- A primeira execução no GitHub (PR #20, commit `c43a07d`) falhou, como esperado, no passo `Check dependency resolution`, com `ERESOLVE` (conferido pelo usuário no log). O conflito foi corrigido pelo [ADR 0040](0040-nodemailer-peer-override.md).
- O CI não bloqueia o merge: não há proteção de branch.
- Não substitui o QA: não faz E2E nem confere o banco.
- O build precisa de rede para o `next/font/google`.
