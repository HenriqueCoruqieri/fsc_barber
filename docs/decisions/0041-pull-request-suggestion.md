# 0041 — Sugestão de Pull Request para entregas grandes

- Status: aceita
- Data: 2026-12-24

## Contexto

Com o CI ([ADR 0039](0039-github-actions-ci.md)) e o preview da Vercel, entregas grandes ganham uma camada de verificação antes do deploy de produção (que acontece no merge na `main`) se saírem por Pull Request. O fluxo de agentes só commitava direto na `main`. Esta decisão **complementa** o 0039 e o [0007](0007-github-issues-backlog.md): o orquestrador e os agentes continuam sem push, PR ou merge (rules.md, seções 3 e 4).

## Decisão

- **A decisão é do usuário.** O arquiteto só sugere, no cabeçalho do plano: `Sugestão de PR: sim | não — motivo`, `Branch sugerida` e `Decisão do usuário: pendente | PR | main`. O `/consult` (na aprovação do plano) e o `/implement` (na preparação, se a decisão ainda estiver `pendente`) perguntam e gravam a resposta no `plan.md`, para a retomada não perguntar de novo. Plano antigo sem os campos vale como `não`.
- **Critério do `sim`:** migration Prisma, `RN-*` nova ou alterada, ADR novo, mudança de autenticação ou autorização (sessão, `getPanelAccess`/`getPanelActionAccess`, `proxy.ts`, `app/_lib/auth.ts`, tokens) ou mais de uma etapa; também dependência nova ou de versão principal, `next.config.ts`, `.github/workflows/`, variável de ambiente e o que afete build ou deploy. `/fix` e refactor de uma etapa: `não`. Na dúvida, `sim`.
- **Branch:** `<tipo>/<slug>` (tipo do Conventional Commits predominante, slug do plano, em inglês e kebab-case, como `ci/check-migrations`).
- **Quem faz o quê:** o **usuário** cria a branch, faz push, abre o PR e faz o merge. Nenhum agente nem o orquestrador roda `git switch`, `checkout`, `branch <nome>`, `fetch`, `pull`, `push`, `merge` ou `gh`; com decisão `PR`, o orquestrador mostra os comandos e confere a branch com `git branch --show-current` (só leitura). Os commits por etapa não mudam (um por etapa, só a linha de assunto), feitos na branch.
- **Título e descrição:** o **arquiteto** os monta num novo **Modo PR**, no encerramento do `/implement`: o orquestrador roda `git log --oneline main..HEAD` e `git diff --stat main...HEAD` (o arquiteto não tem Bash) e o arquiteto grava `.claude/flow/<slug>/pr.md`, devolvendo `PR_READY`. O padrão é o dos PRs #20 e #21: título em Conventional Commits, em inglês, sem escopo e sem ponto final; corpo em português com Contexto, O que muda, Etapas, Limites/Fora do escopo, Referências (ADRs), `Closes #N` e, com migration, **Ordem de merge**. Sem tokens, senhas, links de e-mail, valores de `.env` nem dados pessoais. O `commit-manager` não muda.
- **Merge commit,** que preserva os commits por etapa.
- **Ordem com migration:** CI verde → migration aplicada no banco de produção → merge. Merge antes da migration faz o deploy da Vercel subir código novo sobre schema antigo. Como entre o `migrate deploy` e o merge o código antigo de produção roda sobre o schema novo, a migration precisa ser **compatível com o código anterior** (aditiva); remover, renomear ou trocar o tipo de coluna ou tabela fica em duas entregas (expand/contract), e o arquiteto aponta isso no plano.
- **Banco compartilhado:** se o `.env` local usa o mesmo Neon da produção, a migration já foi aplicada pelo usuário na etapa de backend (para o QA testar) e o passo do PR vira só conferência (`npx prisma migrate status`); se o banco local for outro, o usuário roda `npx prisma migrate deploy` no de produção, com o dev server parado. O ADR não afirma qual é a configuração atual.
- **Aviso do preview:** sem `DATABASE_URL` própria para o ambiente Preview da Vercel, o preview do PR usa o banco de produção; com migration pendente ele pode falhar sem que isso seja bug da entrega. O QA continua sendo a validação funcional ([ADR 0005](0005-mcp-based-testing.md)). Banco de preview fica fora de escopo.
- **CI não bloqueia o merge:** a `main` continua sem proteção (ADR 0039); o fluxo recomenda esperar o CI verde, sem exigir.
- **`/fix`** segue direto na `main`, sem sugestão de PR, e avisa se começar fora dela; bug com migration ou que muda regra continua indo para o `/consult`.

## Alternativas consideradas

- Tudo direto na `main`: sem a camada do CI e do preview nas entregas grandes.
- PR obrigatório para toda entrega: peso demais para fixes e refactors pequenos.
- O orquestrador criando a branch: descartado pelo usuário; a decisão e os comandos de git ficam com ele.
- Agentes fazendo push e PR: contraria o rules.md (seções 3 e 4) e o escopo do `GITHUB_PAT` (só Issues).
- O `commit-manager` montando o PR: o usuário preferiu o arquiteto, que tem a visão da entrega toda.

## Consequências

- O arquiteto ganha o Modo PR e o arquivo `pr.md` (novo artefato de `.claude/flow/`); o `tools:` dele não muda, e nenhuma ferramenta nova do GitHub é liberada.
- `closes #N` fecha a issue no merge do PR na `main` (ou no push, quando a entrega foi direto na `main`).
- Esta própria entrega (ADR novo, logo `sim`) foi direto na `main`, por escolha do usuário.
