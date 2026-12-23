# 0039 — CI com GitHub Actions

- Status: aceita
- Data: 2026-12-23

## Contexto

O projeto não tinha verificação automática fora da máquina de quem desenvolve. Um conflito de dependência (`nodemailer` 10.6.1 contra o peer opcional `^7.0.7` do `next-auth` 4.24.13) derruba o `npm install` na Vercel. Esta decisão **complementa** o [ADR 0005](0005-mcp-based-testing.md): o E2E continua via MCP.

## Decisão

Um workflow do GitHub Actions (`.github/workflows/ci.yml`), disparado em `pull_request` e em push na `main`, com o job `quality` (Ubuntu, Node 24):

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

## Alternativas consideradas

- Jenkins: exige um servidor próprio para manter.
- Só o build da Vercel: não roda lint nem testa migrations.

## Consequências

- A primeira execução no GitHub (PR #20, commit `c43a07d`) falhou, como esperado, no passo `Check dependency resolution`, com `ERESOLVE` (conferido pelo usuário no log). O conflito foi corrigido pelo [ADR 0040](0040-nodemailer-peer-override.md).
- O CI não bloqueia o merge: não há proteção de branch.
- Não substitui o QA: não faz E2E nem confere o banco.
- O build precisa de rede para o `next/font/google`.
