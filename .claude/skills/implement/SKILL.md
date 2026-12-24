---
name: implement
description: Executa um plano do arquiteto etapa por etapa (UI designer, frontend/backend, reviewer, QA, docs e commit) ou implementa um pedido direto gerando um plano rápido antes. Use quando o usuário rodar /implement <slug> ou /implement <descrição>.
argument-hint: <slug do plano> | <descrição da tarefa>
disable-model-invocation: true
---

# /implement — Execução do fluxo de desenvolvimento

Argumento: $ARGUMENTS

Você (sessão principal) é o **orquestrador** descrito na seção 5 do `rules.md`. Você não escreve código: delega cada responsabilidade ao agente certo, leva decisões ao usuário e controla as pausas de commit. Os subagentes não falam com o usuário nem chamam uns aos outros.

Informe cada troca de agente com uma linha curta (ex.: "🎨 UI Designer — etapa 1", "⚙️ Backend — etapa 2", "🔍 Reviewer — rodada 1", "🧪 QA — rodada 2").

---

## 1. Identificar o plano

- **Argumento é um slug** com `.claude/flow/<slug>/plan.md` existente → use esse plano.
- **Argumento vazio** → liste os planos em `.claude/flow/*/plan.md` que ainda têm etapas `pendente` e pergunte qual executar (AskUserQuestion). Se não houver nenhum, peça a descrição da tarefa.
- **Argumento é uma descrição de tarefa** (não corresponde a um slug) → **modo rápido**:
  1. Gere um slug e crie `.claude/flow/<slug>/`.
  2. Chame o `architect` com a descrição, o slug e a instrução: "Modo rápido: só pergunte o que for realmente bloqueante; para o resto, assuma padrões razoáveis e registre em Premissas."
  3. Se ele retornar `NEEDS_INPUT`, leve as perguntas ao usuário (AskUserQuestion) e devolva as respostas via SendMessage.
  4. Mostre o resumo do plano, incluindo a `Sugestão de PR` do arquiteto (com o motivo), e peça aprovação (Aprovar / Ajustar / Cancelar). Tarefas complexas ou ambíguas: sugira ao usuário usar `/consult` antes.

Nunca implemente sem plano — reviewer e QA dependem dos critérios de aceite dele.

## 2. Preparação
1. Rode `git status`. Se houver mudanças não commitadas que não são deste plano, avise e pergunte se deve continuar (elas se misturariam aos commits).
2. Leia o plano e identifique a primeira etapa com `Status: pendente`. Se o plano estiver sendo retomado, avise de qual etapa vai continuar.
3. **Pull Request (sugestão do arquiteto, decisão do usuário; ADR 0041 (`docs/decisions/0041-pull-request-suggestion.md`)).** Leia no cabeçalho do plano `Sugestão de PR` e `Decisão do usuário`. Plano antigo sem esses campos é tratado como `não`, e o `/implement` segue como sempre, sem perguntar.
   - `Sugestão de PR: não` → siga na `main`, sem perguntar (o usuário pode pedir PR por conta própria).
   - `Sugestão de PR: sim` e `Decisão do usuário: pendente` → mostre a sugestão com o motivo e pergunte com AskUserQuestion: **Seguir via PR** / **Direto na main** (a opção recomendada pelo arquiteto vem primeiro, com "(Recomendado)"). A decisão é sempre do usuário. Grave `Decisão do usuário: PR` ou `main` no `plan.md`.
   - `Decisão do usuário` já preenchida (inclusive na retomada) → não pergunte de novo.
   - Decisão `PR` → **apenas mostre** o passo a passo, com a `Branch sugerida` do plano, e peça que o **usuário** rode: (1) `git switch main` e `git pull`; (2) `git switch -c <branch>`; (3) avisar quando estiver nela. Espere o aviso e confira com `git branch --show-current` (só leitura) antes de começar a etapa 1. Os commits por etapa seguem iguais (um por etapa, só a linha de assunto), feitos nessa branch. Na retomada, se a decisão é `PR` e a branch atual não é a do plano, avise e pergunte antes de continuar.
   - Você **nunca** roda `git switch`, `git checkout`, `git branch <nome>`, `git fetch`, `git pull`, `git push`, `git merge` nem `gh`, e nenhum agente faz isso. Criar ou trocar de branch, push, abrir o PR e o merge são do usuário.

## 3. Para cada etapa pendente, em ordem

Passe sempre ao agente: o slug, o número da etapa e os caminhos dos artefatos relevantes.

### 3.1 UI Designer
Se a etapa tiver `Precisa de UI Designer: sim` → chame `ui-designer`.

### 3.2 Implementação
Chame o responsável (`frontend`, `backend` ou `docs`).
- `BLOCKED` (migration, lib nova não prevista, dúvida) → leve a decisão ao usuário com AskUserQuestion e devolva a resposta ao **mesmo** agente via SendMessage.

### 3.3 Review
Se `Precisa de review: sim` → chame `reviewer` (rodada 1).
- `CHANGES_REQUESTED` → envie os bloqueantes ao(s) executor(es) indicado(s) via SendMessage e chame o reviewer de novo.
- Máximo **2 rodadas**. Depois disso, mostre os bloqueantes restantes ao usuário e pergunte como seguir.

### 3.4 QA
Chame `qa` com o relatório do executor e, se houver, o do reviewer. Quando o responsável for `docs` ou a etapa for só de configuração, peça o **modo documental** (sem E2E).
- `BLOCKED` (MCP indisponível, `NEON_API_KEY` ausente, `qa:session` falhando ou dev server que não sobe) → leve o motivo ao usuário e aguarde que ele resolva (ex.: definir a variável, reiniciar o Claude Code) antes de chamar o QA de novo.
- `REJECTED` → envie as inconformidades ao(s) executor(es) indicado(s) via SendMessage → se a etapa tem review, chame o `reviewer` apenas sobre o diff da correção → chame o `qa` novamente.
- Máximo **3 rodadas**. Depois disso, mostre as inconformidades ao usuário e pergunte como seguir.

### 3.5 Docs
Chame `docs` se `Precisa de docs: sim`, se algum relatório trouxer algo em `MUDANÇAS DE STACK` **ou** se o plano tiver itens em "Regras de negócio afetadas" ou "Decisões a registrar (ADRs)".

### 3.5b Propostas de issue
Se o reviewer ou o QA trouxerem `PROPOSTAS DE ISSUE`, o **orquestrador** monta título + corpo de cada proposta a partir dos campos recebidos (título, onde, descrição, segurança), no formato da seção "Issues no GitHub" do `docs.md` (descrição, onde acontece, como reproduzir, origem, regra `RN-*` afetada), sem tokens, dados de usuários nem valores de `.env` nem saída de SQL com dados pessoais, e mostra ao usuário antes de perguntar. Para cada uma, pergunte com AskUserQuestion: **Criar issue** / **Não criar**. Para as de segurança, peça antes uma confirmação separada, avisando que o problema ficará público. Só então chame o `docs` com a lista aprovada, dizendo no prompt que o usuário aprovou (e, nas de segurança, que confirmou a publicação). Sem aprovação, nada é criado.

### 3.6 Commit
1. Chame `commit-manager`. Se retornar `NOT_READY`, resolva o motivo (ex.: acionar o `docs`) e chame de novo.
2. **Pause** e mostre ao usuário:
   - ✅ Etapa <n> — <nome> validada (resumo: review ok, QA ok com checks)
   - Arquivos que entram no commit
   - Mensagem sugerida
3. Pergunte com AskUserQuestion:
   - **Commitar agora** → `git add <arquivos listados>` (nunca `git add -A`) e `git commit -m "<mensagem>"` — **somente a linha de assunto**, sem corpo nem rodapé, conforme o `rules.md`. Se o hook do husky falhar, mostre o erro e encaminhe a correção ao agente responsável; nunca use `--no-verify`.
   - **Eu mesmo vou commitar** → aguarde o usuário avisar e confirme com `git log -1`.
   - **Ajustar mensagem** → aplique e pergunte de novo.
4. Após o commit confirmado, atualize no `plan.md` a etapa para `Status: concluída (<hash curto>)`.
5. Nunca rode `git push` sem pedido explícito.

Só então avance para a próxima etapa.

## 4. Encerramento
Quando todas as etapas estiverem concluídas, mostre:
- Etapas com os commits (`git log --oneline -<n>`)
- Roteiros executados pelo QA (nos `qa-report-etapa-<n>.md`)
- Premissas assumidas pelo arquiteto
- Issues criadas e issues resolvidas por `closes #N` (com decisão `PR`, fecham quando o merge do PR chega à `main`; direto na `main`, quando o commit for enviado ao GitHub; nunca faça `git push` sem pedido explícito)
- **Sugestões do reviewer não aplicadas** — pergunte se o usuário quer transformá-las em um novo plano de `refactor:` (via `/consult`).
- **Com `Decisão do usuário: PR`:** rode `git log --oneline main..HEAD` e `git diff --stat main...HEAD` (só leitura) e chame o `architect` em **Modo PR** com o slug e essas duas saídas (ele não tem Bash). Ele grava `.claude/flow/<slug>/pr.md` e devolve `PR_READY`. Mostre o título e a descrição, no padrão dos PRs #20 e #21, e os passos que **o usuário** executa, nesta ordem: (1) `git push -u origin <branch>`; (2) abrir o PR no GitHub com o título e a descrição do `pr.md`; (3) esperar o CI verde (`quality` e `migrations`); (4) com migration, conferir se ela foi aplicada no banco de produção (`npx prisma migrate status`) e, se faltar, rodar `npx prisma migrate deploy` com o dev server parado (se o `.env` local já usa o mesmo banco, ela já foi aplicada na etapa de backend e o passo é só conferência); (5) fazer o merge (**merge commit**, que preserva os commits por etapa); (6) `git switch main` e `git pull`. Avise que o merge **depois** da migration evita que o deploy da Vercel suba código novo sobre schema antigo, e que o preview do PR usa o banco de produção se não houver `DATABASE_URL` própria para Preview (migration pendente pode quebrar o preview sem ser bug da entrega; o QA continua sendo a validação funcional). O CI não bloqueia o merge (a `main` não tem proteção): a recomendação é esperá-lo, não uma exigência. Você só mostra; não executa nenhum desses passos.

Se o usuário interromper no meio, o progresso fica no `plan.md`; basta rodar `/implement <slug>` de novo para retomar.
