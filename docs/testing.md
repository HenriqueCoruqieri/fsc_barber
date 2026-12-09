# Testes

Estratégia de validação, usuários de teste, checklist de regressão e evoluções. As regras de segurança do Neon MCP ficam no [`rules.md`](../rules.md) (seção 3, "Uso do MCP do Neon"), porque valem para vários agentes. O comportamento esperado do sistema está em [`business-rules/`](business-rules/README.md).

## Estratégia
Não há runner de testes nem specs salvos. A validação de cada etapa é feita pelo agente `qa` em três camadas:
1. **Checks estáticos:** `npx tsc --noEmit`, `npm run lint`, `npm run build`.
2. **E2E exploratório no navegador** via MCP do Playwright (roteiros com navegação, interação, `browser_snapshot`/screenshot, estados de erro/vazio/loading e viewports 390x844 e 1440x900).
3. **Runtime e banco:** erros e logs do dev server pelo next-devtools (`nextjs_index` + `nextjs_call` com `get_errors`/`get_logs`) e conferência no Neon (`run_sql` só com `SELECT`) do que as mutações gravaram.

Ressalva honesta: o E2E via MCP não fica salvo e pode variar entre rodadas. O checklist abaixo e os roteiros registrados nos relatórios (`qa-report-*.md`, `bug-report.md`) compensam em parte.

## Usuários QA e `qa:session`
- `npm run -s qa:session` cria ou atualiza `qa1@fsc-barber.test` ("QA Tester 1") e `qa2@fsc-barber.test` ("QA Tester 2"), grava neles uma **senha aleatória nova a cada execução** (hash bcrypt) e imprime um JSON no stdout (`baseUrl`, `cookieName`, e por usuário `email`, `name`, `userId`, `sessionToken`, `expires`, `password`). O `sessionToken` é um **JWT** do NextAuth (24h, assinado com `NEXTAUTH_SECRET` do `.env`, obrigatória). Também cria a fixture `qa-google@fsc-barber.test` (sem senha, com `Account` `google` fictício), que sai no JSON só com `email`, `name` e `userId`, para testar os conflitos sem OAuth real. Não cria linhas em `sessions`. É a escrita de dados de teste do fluxo de QA; a única outra permitida é o `panel:link-member` restrito descrito abaixo.
- Também cria `qa-owner@fsc-barber.test` ("QA Owner", `OWNER`) e `qa-barber@fsc-barber.test` ("QA Barber", `BARBER`), com o mesmo tratamento de qa1/qa2 (senha aleatória nova, `emailVerified` marcado, JWT e `password` no JSON), vinculados (`BarbershopMember`, upsert a cada execução) à **Barbearia QA** dedicada (próximo item). O JSON ganha `qaBarbershopId` (o UUID fixo dela). O `--reset` preserva `qa-owner` e `qa-barber`.
- **Barbearia QA** (ADR 0024; `prisma/qa-session.ts`): criada por upsert a cada execução do `qa:session`, sem depender do seed. UUID fixo `5a1c0000-0000-4000-8000-000000000000`, nome "Barbearia QA", horários de segunda a sábado 08:00–18:00 com **domingo fechado** e catálogo-base de **7 serviços** com UUIDs fixos: os 6 do seed (Corte de Cabelo, Barba, Pézinho, Sobrancelha, Massagem, Hidratação, com durações variadas) mais "Relaxamento capilar", **inativo e sem imagem** (para testar abas, placeholder e, nas próximas etapas, o filtro público e a recusa de reserva). Fora do `--reset` o upsert não sobrescreve nada (`update: {}`), então edições do QA durante a sessão são preservadas. O `--reset` depois de apagar as reservas QA **restaura** barbearia, horários e serviços-base aos valores-base (inclusive `active` e `imageUrl`), apaga os serviços extras sem reservas e desativa os extras que ainda tiverem reservas (stderr: "Catálogo da Barbearia QA restaurado: N serviços extras removidos, M desativados"). As fixtures e os vínculos antigos na barbearia mais antiga do seed deixam de ser usados (as reservas antigas dos usuários QA saem no próximo `--reset`). Risco aceito: "Barbearia QA" aparece na listagem pública do banco de dev. Os UUIDs e a grade são replicados no script (sem imports de `app/`).
- **Exceção de escrita do QA: `panel:link-member`.** O QA pode rodar `npm run panel:link-member -- --email <e> --barbershop-id <uuid> --role OWNER|BARBER` **apenas** com e-mails `qa-*@fsc-barber.test` (inclusive `qa-signup-*`) e **apenas** com o `qaBarbershopId` devolvido pelo `qa:session`, para testar o vínculo de contas criadas pelo app. A saída só traz `userId`, `barbershopId` e `role`. O vínculo de `qa-signup-*` sai por cascade no `--reset`. Qualquer outro e-mail ou barbearia é proibido.
- Use sempre `-s` (sem ele o npm quebra o JSON do stdout). O script recusa `NODE_ENV=production` e exige Node >= 22.18.
- **`--panel-fixtures`** (`npm run -s qa:session -- --panel-fixtures`): além do descrito acima, cria reservas do `qa2` em `qaBarbershopId`, com `priceAtBooking` do serviço, para o dashboard do painel: hoje nos horários da grade de atual-2 a atual+2 (posição do horário atual na grade) e amanhã às 10:00 (Brasília). Alterna só os serviços **ativos** da Barbearia QA. Horários já ocupados são pulados pelo índice único `(barbershopId, date)` (`skipDuplicates`), então é idempotente; o stderr informa "Fixtures do painel: N criadas, M puladas". O `--reset` as remove (reservas dos usuários QA). Limitação: fora de 08:30 a 17:30 os status "Em atendimento" e "Concluído" podem não aparecer. O `qa-session.ts` **replica** a grade (08:00 a 18:00, 30 min) e o fuso de Brasília, pois o ts-node ESM não resolve imports de `app/`; mudança na grade (RN-DI-01) precisa ser espelhada ali. A flag faz parte do `qa:session`, a escrita já permitida ao QA, sem nova exceção.
- `npm run -s qa:session -- --reset` apaga antes as reservas dos usuários QA e dos `qa-signup-*@fsc-barber.test`, e depois esses usuários `qa-signup-*` (o QA o roda ao final de cada execução). Cadastros de teste usam só e-mails `qa-signup-<sufixo>@fsc-barber.test`. O `--reset` também apaga os `verification_tokens` com `identifier` terminado em `@fsc-barber.test` e os arquivos de `.mail-outbox/` cujo nome termine em `@fsc-barber.test.json` (os de outros destinatários são preservados; pasta ausente não dá erro).
- O `qa:session` marca `emailVerified` (coluna `email_verifield`) em qa1 e qa2 a cada execução, para que as reservas continuem funcionando quando a verificação de e-mail passar a ser exigida. A fixture `qa-google` fica sem verificação e sem senha.
- Com a `password` do JSON o QA testa o login real pelo formulário de credenciais (`/api/auth/signin`). Fontes: `prisma/qa-session.ts`.
- O QA injeta o cookie (`next-auth.session-token`) no Playwright com `browser_run_code_unsafe` (`page.context().addCookies(...)`; único uso permitido dessa ferramenta) ou, se indisponível, `browser_evaluate` com `document.cookie`. O qa2 existe para testar a regra de dono do recurso.
- Destinatários `*.test` nunca recebem envio real em dev (ADR [0015](decisions/0015-configurable-email-provider-resend-or-smtp.md)): o QA pode rodar com qualquer `EMAIL_PROVIDER` e os links vêm sempre do outbox. Se notar `EMAIL_PROVIDER=resend|smtp` no `.env`, registra no relatório. O QA nunca altera o `.env`.
- Para a regressão, o `build` pode rodar com o dev server ativo no Next 16 (o dev usa `.next/dev`); o QA nunca para um dev server que não subiu.
- O Playwright do MCP roda com janela visível (`.mcp.json` sem `--headless`, só `--isolated`), para acompanhar os testes.
- Dev server: o QA verifica se `http://localhost:3000` responde; se não, sobe `npm run dev` em background e o encerra ao final só se foi ele que o subiu.
- Os tokens de sessão e as senhas do JSON nunca vão para relatórios. A saída do `qa:session` nunca é salva em arquivo (nem com `>`) nem lida por outro meio (ex.: `file://` no navegador). Se algo for negado (permissão, classificador, hook), o QA retorna `BLOCKED` com o motivo e não busca caminho alternativo.

## E-mails em dev (outbox)
Fora de produção, `sendEmail` (`app/_lib/email.ts`) sempre grava o e-mail em `.mail-outbox/` (ignorada pelo git) e imprime no console só uma linha com destinatário, assunto e caminho do arquivo, nunca o link nem o token. Só envia de verdade com `EMAIL_PROVIDER` `resend` ou `smtp`, e nunca para destinatários `*.test` (ADR [0015](decisions/0015-configurable-email-provider-resend-or-smtp.md)).
- **Arquivo:** `.mail-outbox/<yyyyMMddTHHmmssSSS>-<verify|reset>-<destinatario>.json`, com o destinatário em minúsculas e caracteres fora de `[a-z0-9@._-]` trocados por `_`. Conteúdo: `{ to, subject, type, url, text, html, createdAt }`.
- **Regra de leitura do QA (exceção restrita, ver `.claude/agents/qa.md`):**
  - Só `Read` de arquivos cujo nome **termine em** `@fsc-barber.test.json` (destinatário terminado em `@fsc-barber.test`, igual à limpeza do `qa:session`; nome que só contém o domínio não vale), localizados antes com `Glob` pelo nome.
  - A leitura serve só para extrair o `url` e abri-lo com `browser_navigate`.
  - URL e token nunca vão para relatório (usar `<link do e-mail>`), arquivo ou outra ferramenta além do `browser_navigate`, inclusive o Neon (conferir pelo `identifier` e pelo formato do hash).
  - Leitura negada leva a `BLOCKED`, sem alternativa: proibidos `Bash` (`cat`/`type`), `get_logs`, `file://` e arquivos de outros destinatários.
  - A limpeza é feita por `npm run -s qa:session -- --reset`.
- **Sugestão ao usuário** (nenhum agente altera settings): se o classificador ou as permissões bloquearem essa leitura, o próprio usuário pode adicionar `Read(./.mail-outbox/**)` em `.claude/settings.local.json`.
- **Log esperado:** `JWT_SESSION_ERROR` com `SESSION_REVOKED` só aparece quando uma sessão revogada é usada (depois de `resetPassword`, ou para um usuário que não existe mais): o callback `jwt` lança de propósito (ADR [0014](decisions/0014-session-revocation-after-password-reset.md)). Em `/api/auth/session` o cookie é limpo e a sessão volta vazia; em `getServerSession` de RSC e actions só devolve `null`, e o cookie é limpo na próxima chamada do `SessionProvider`. Não é erro novo e não bloqueia o QA; a sua **presença sem uma redefinição de senha** é que indica problema. O callback é fail-open: se a consulta ao banco falhar, só aparece o log genérico `[auth] Falha ao verificar a revogação da sessão.` e a sessão continua.
- **Actions sem consumidor de UI:** server actions que nenhuma página ou componente importa não entram no `server-reference-manifest.json`, então não há ID para chamá-las com o header `Next-Action`. Agora `requestPasswordReset`, `resetPassword`, `verifyEmail` e `resendVerificationEmail` têm telas e são validadas por E2E (roteiros em "Verificação de e-mail e redefinição de senha" abaixo). Uma action futura sem consumidor só é validável por leitura de código; o QA não cria consumidor nem força a action por fora da UI.
- **Log do dev server e `next.config.ts`:** `logging.serverFunctions: false` e `logging.incomingRequests.ignore: [/[?&]token=/]` (ADR [0015](decisions/0015-configurable-email-provider-resend-or-smtp.md), herdado do 0012) fazem o `get_logs` não mostrar chamadas de server functions (`ƒ verifyEmail` etc., com argumentos) nem requisições com `token=`. A ausência dessas linhas é esperada, não falha de observabilidade. **Depois de mudar o `next.config.ts` o dev server precisa ser reiniciado** (o QA só reinicia o que ele mesmo subiu; se o servidor é do usuário, pede o reinício).

### Roteiro manual do usuário: envio real por SMTP (Gmail)
Fora do QA (que nunca liga provedor real nem altera o `.env`). Configuração no README, seção `EMAIL_PROVIDER`, Resend e SMTP.
1. No `.env`, definir `EMAIL_PROVIDER=smtp`, `SMTP_USER` (Gmail dedicado) e `SMTP_PASS` (senha de app) e, opcionalmente, `EMAIL_FROM`. Remover `EMAIL_DELIVERY` e reiniciar o dev server.
2. Cadastrar uma conta com um e-mail real diferente do remetente: o e-mail de verificação chega, com remetente "FSC Barber", e também é gravado no outbox.
3. Com `SMTP_PASS` errada, pedir o reenvio de verificação: o toast continua de sucesso em dev (o `ok` vem do outbox) e o log mostra `[email] Falha no envio SMTP (<name>, EAUTH)`, sem credenciais.
4. Um cadastro `@fsc-barber.test` com o SMTP ligado não gera tentativa de envio.

## Neon MCP nos testes
As regras (só leitura, ferramentas permitidas, `project_id`, colunas de credenciais proibidas, só `SELECT`) estão na seção 3 do [`rules.md`](../rules.md). Consulta útil para conferir o que uma mutação gravou (sempre com `LIMIT`, `project_id: "delicate-heart-92192986"`, sem colunas de credenciais, incluindo `"User".password`; para ela só testes booleanos como `password IS NOT NULL` e `password LIKE '$2%'`):

```sql
SELECT b."id", b."serviceId", b."barbershopId", b."date", u."email"
FROM "Booking" b
JOIN "User" u ON u."id" = b."userId"
WHERE u."email" IN ('qa1@fsc-barber.test', 'qa2@fsc-barber.test')
ORDER BY b."date" DESC
LIMIT 20
```

As tabelas de domínio (`"User"`, `"Booking"`, `"BarbershopService"`, `"Barbershop"`) levam aspas por terem nome maiúsculo; as do NextAuth são minúsculas (`accounts`, `sessions`, `verification_tokens`).

## Checklist de regressão
**Deslogado**
- `/` carrega as barbearias.
- A busca leva a `/barbershops?...` com resultados.
- Busca ao vivo na home (RN-BU-01, ADR 0017): digitar sem clicar na lupa leva, após cerca de 300 ms, a `/?title=<termo>` com os resultados na home (atalhos, banner e seções somem; saudação e campo ficam), o foco permanece no input (também em 390x844) e digitação rápida não gera uma navegação por tecla.
- Apagar o campo (ou deixar só espaços) volta a `/` com todas as seções normais.
- Logo ou "Inicio" durante a busca (inclusive com o spinner ativo) levam a `/` e esvaziam o campo.
- Enter e lupa levam a `/barbershops?title=<termo>` (sem navegação extra para `/?title=`); só espaços não navega; em `/barbershops` digitar não navega.
- Voltar e avançar do navegador mantêm o campo sincronizado com a URL e com os resultados.
- `role="status"` com `aria-live="polite"` existe na home sem termo (vazio) e com termo ("N barbearias encontradas" ou "Nenhuma barbearia encontrada"); o spinner aparece na lupa na busca ao vivo e no submit.
- `/barbershops/[id]` mostra os serviços.
- Tentar agendar pede login.
- `/bookings` deslogado se comporta como hoje.

**Logado (qa1)**
- Criar um agendamento e conferir no banco (`"Booking"`, SELECT).
- O horário ocupado não aparece de novo, nem na lista de **outro serviço da mesma barbearia** (RN-DI-04); em um serviço de outra barbearia, no mesmo dia, o horário continua aparecendo.
- `/bookings` lista o agendamento.
- Cancelar remove o agendamento da lista e o banco confirma.
- O qa2 não vê nem cancela o agendamento do qa1.
- Conflito de horário entre qa1 e qa2 (contextos de navegador separados, dia e horário iguais, sheets abertos), em duas variantes: **mesmo serviço** e **serviços diferentes da mesma barbearia** (o conflito é por barbearia, ADR 0016): qa1 confirma; qa2 confirma e vê o toast neutro "Este horário acabou de ser reservado. Escolha outro horário.", o sheet continua aberto com o dia mantido, nenhum horário selecionado, o horário do qa1 some da lista, o foco fica no grupo "Horários disponíveis" e o Neon mostra 1 reserva (do qa1) para o `barbershopId` e `date`, com `barbershopId` igual ao do serviço. O qa2 escolhe outro horário e a reserva conclui. Se o conflito esvaziar a lista, aparece "Não há horários disponíveis para este dia".
- Integridade de `"Booking"` (SELECT, após migrations de reserva): 0 grupos com mais de uma reserva por `("barbershopId", "date")` e 0 reservas com `b."barbershopId" <> s."barbershopId"` (join com `"BarbershopService"`); `pg_indexes` de `Booking` tem `Booking_barbershopId_date_key` e `BarbershopService_id_barbershopId_key` existe; `pg_constraint` tem `Booking_serviceId_barbershopId_fkey` e `Booking_barbershopId_fkey`.
- Clique duplo em "Confirmar": o botão mostra "Confirmando..." e fica `aria-disabled`, e o Neon tem 1 linha. Fechar o sheet (X, Esc, fora) durante o envio não fecha; fora do envio limpa dia e horário.
- Fuso (issue #2): a grade é sempre de Brasília, então o resultado não pode depender do navegador. Repetir o fluxo (horários do dia, "hoje" sem horários passados nem o atual, reserva, card em `/bookings` e resumo) com contextos Playwright de `timezoneId` `America/Sao_Paulo`, `America/Manaus`, `UTC` e `Asia/Tokyo`: mesmos horários, mesmo dia e hora no card/resumo e mesmo `date` no Neon. A tela mostra o rótulo "Horários disponíveis" acima dos horários (não há mais aviso de fuso).

**Login por senha**
- `/api/auth/signin` com qa1 e a senha do `qa:session` entra; senha errada e e-mail inexistente não entram; `qa-google` com qualquer senha dá `error=GOOGLE_ACCOUNT`.
- E-mail com maiúsculas e espaços entra.
- Pelo dialog (menu e `/barbershops/[id]` > Reservar, deslogado): abas "Entrar" e "Cadastrar", botão Google nas duas. Login do qa1 fecha o dialog, mostra toast e atualiza o menu sem reload. Senha errada e e-mail inexistente mostram "E-mail ou senha inválidos"; `qa-google` mostra a mensagem de conta Google. Campos vazios ou inválidos não fazem requisição a `/api/auth/callback/credentials`.
- Cadastro pela aba "Cadastrar" com `qa-signup-<sufixo>@fsc-barber.test` (também com maiúsculas e espaços no e-mail): o dialog fecha, aparece "Conta criada com sucesso!" e o menu mostra o nome já logado (login automático). Neon: e-mail em minúsculas e `password LIKE '$2%'`. Enquanto o e-mail não é confirmado, "Reservar" em `/barbershops/[id]` abre o dialog "Confirme seu e-mail" e o sheet não abre (RN-AG-12); depois de confirmar pelo link do outbox, a conta consegue reservar (Neon: 1 `"Booking"` do usuário). A resposta `EMAIL_NOT_VERIFIED` do servidor não é alcançável pela UI: validada por leitura de código (`create-booking.ts:42-52`), sem forçar a action por fora.
- Cadastro com e-mail já existente mostra "Este e-mail já está cadastrado." no campo e-mail; com `qa-google@fsc-barber.test` mostra a mensagem de conta Google; nenhum usuário novo no banco. Campos inválidos (senha curta, sem número, confirmação diferente) não chamam a action, e a `createUser` chamada direto com dados inválidos (inclusive `null`) devolve `{ error }`, sem 500.
- Ao final, `npm run -s qa:session -- --reset` remove os `qa-signup-*` (Neon: contagem 0).
- `/?authError=google-conflict` mostra o aviso de conflito; sem o parâmetro (ou com valor desconhecido) não mostra.
- `/api/auth/session` tem `user.id` e nunca `password`.
- "Sair" desloga.

**Verificação de e-mail e redefinição de senha** (links lidos do outbox, regra de leitura em "E-mails em dev"; limpeza com `qa:session -- --reset`)
- Verificação (RN-AU-15): cadastrar `qa-signup-<sufixo>@fsc-barber.test` mostra o toast com a menção ao link; a home mostra o aviso "E-mail não verificado". Abrir o link (GET) mostra "Confirme seu e-mail" e **não** consome o token (Neon: `emailVerified` ainda nulo); clicar em "Confirmar e-mail" mostra "E-mail confirmado!", o Neon marca `emailVerified` e o aviso some. Reabrir o mesmo link mostra "Link inválido ou expirado.".
- Reenvio (RN-AU-16): "Reenviar e-mail" no aviso da home gera novo arquivo no outbox; o link antigo fica inválido. Conta verificada e conta Google não veem o aviso (qa1 e `qa-google`).
- Esqueci a senha (RN-AU-13): pelo link "Esqueci minha senha" da aba Entrar, e-mail existente e inexistente (e conta Google) mostram a **mesma** mensagem genérica; só a conta com senha gera arquivo `reset` no outbox; e-mail inválido mostra erro de validação.
- Rate limit (RN-AU-12): segundo pedido em menos de 60 s não gera novo arquivo no outbox (no reenvio, toast "Aguarde alguns instantes antes de pedir outro e-mail."; no esqueci a senha, a mesma mensagem genérica).
- Redefinição (RN-AU-14): abrir o link de reset, validar senha curta e confirmação diferente (sem chamar a action), redefinir com sucesso mostra "Senha redefinida" e **não** loga automaticamente. Com a sessão da mesma conta aberta antes em outro contexto de navegador, o próximo carregamento nesse contexto aparece deslogado (revogação, ADR 0014; o log `SESSION_REVOKED` é esperado). Login com a senha antiga falha e com a nova entra; reabrir o link usado mostra link inválido.
- Links inválidos (RN-AU-18): `/verify-email` e `/reset-password` sem token, com token aleatório e com `token=a&token=b` dão status 200 e o cartão "Link inválido ou expirado." (sem 500); `/verify-email` varia entre logado não verificado (botão de reenvio), logado verificado e deslogado. Metadata `referrer=no-referrer` e `robots=noindex, nofollow` nas páginas com token.
- Login Google pelo dialog (RN-AU-19): a partir de `/verify-email` e `/reset-password` o `callbackUrl` é `/post-login?next=%2F`; nas demais páginas, `/post-login?next=<pathname>` (verificar a URL do `signIn`, sem concluir o OAuth).
- Log: `get_logs` depois do fluxo sem `token=`, sem `ƒ verifyEmail`/`ƒ resetPassword`/`ƒ createUser` e sem as senhas usadas nos testes (só contagem, nunca imprimir trechos); só as linhas `[email]` esperadas. Exige dev server reiniciado após mudança no `next.config.ts`.

- Reserva com e-mail não verificado (RN-AG-12): `qa-signup-<sufixo>` não verificado vê o dialog (com "Reenviar e-mail" gerando arquivo no outbox e "Agora não" fechando, foco de volta em "Reservar"); qa1 e qa2 (verificados) reservam normalmente; deslogado abre o login. Conta Google isenta, só por leitura de código (o `qa:session` não emite sessão para `qa-google`).

**Painel (RN-PA-08 a 52, ADRs 0019, 0022 e 0023)** (membros via `qa:session` + `panel:link-member`)
- Membro verificado (qa-owner "Admin", qa-barber "Barbeiro"): abrir `/` leva a `/panel` mostrando barbearia e papel; login pelo formulário em `/` termina em `/panel`. `/barbershops` e `/bookings` seguem abrindo; 390x844 sem erro.
- Não membro barrado: deslogado `/panel` vai a `/` (307, proxy); qa1 (sem vínculo) `/panel` vai a `/` e a Home dele continua normal.
- Conta com senha não verificada e vinculada: `/panel` vai a `/`, a Home não redireciona e mostra o aviso; após verificar pelo link do outbox, `/` vai a `/panel`.
- Troca de papel ou de vínculo por `panel:link-member` vale na requisição seguinte; após redefinir a senha, o cookie antigo vira anônimo e `/panel` vai a `/` (ADR 0014; `SESSION_REVOKED` no log é esperado). Remoção de vínculo não tem ferramenta: sem cobertura E2E.
- `/post-login` (conferir o `Location` com `maxRedirects: 0`): membro `ok` vai a `/panel`; `?next=/bookings` e `?next=/barbershops/<id>?x=1#a` são preservados; deslogado sem `next` vai a `/`. Vetores de open redirect terminam em `/`: `//evil.com`, `/\evil.com`, `https://evil.com`, `evil.com`, vazio, TAB e quebras de linha no caminho (ex.: `/%09/evil.com`, `/%0d%0a/evil.com`), `/..//evil.com`, `/.//evil.com`, `/a/..//evil.com`, `/%2e%2e//evil.com` e `next` repetido (usa o primeiro valor).
- Login direcionado (RN-PA-16/17): pelo dialog em `/barbershops` (ou outra página), o membro entra e termina em `/panel`; o cliente (qa1) permanece na mesma página, sem `/post-login` nem query string na URL (conferir também a partir de uma URL com `?q=`). Em `/verify-email` e `/reset-password` o login termina em `/` (cliente) ou `/panel` (membro), sem token na URL. Login Google: conferir só o `callbackUrl` (`/post-login?next=...`), sem concluir o OAuth.
- Menu "Painel" (RN-PA-18): aparece no menu lateral só para membro (link para `/panel`); cliente e deslogado não veem.
- Casca e menu (RN-PA-20 a 25), 390x844 sem overflow: "Abrir menu" abre o Sheet com perfil (nome, e-mail, papel) e cartão da barbearia com a contagem de barbeiros (só `BARBER`; o owner não conta).
- Menu por papel: qa-owner vê Dashboard, Agenda, Serviços e preços, Barbeiros, Barbearia, Assinatura e "Ver app do cliente"; qa-barber não vê Barbeiros, Barbearia nem Assinatura.
- "Em breve" inerte (Serviços e preços, Barbeiros, Barbearia, Assinatura; "Agenda" é link): clicar nos itens "Em breve" não navega nem fecha o menu; ficam fora do Tab (leitor de tela lê ", indisponível"). "Dashboard" tem `aria-current="page"` em `/panel`; clicar nele ou em "Ver app do cliente" fecha o menu; "Ver app do cliente" abre `/barbershops` (e `/` leva o membro de volta a `/panel`); "Sair" encerra a sessão e volta a `/`.
- Teclado e foco: Tab alcança só o botão "Abrir menu", os links ativos, "Fechar menu" e "Sair"; Esc fecha o Sheet e devolve o foco ao botão "Abrir menu". Sem nome a saudação é "Olá!".
- Dashboard (RN-PA-26 a 38, ADR 0022): 390x844 sem overflow; em 1440x900 a coluna central não quebra. Antes, rodar `npm run -s qa:session -- --panel-fixtures` e registrar a hora de Brasília do teste. A cobertura dos status só é completa entre 08:30 e 17:30 (antes das 08:00 só há "Confirmado"; depois das 18:30 não há pendentes hoje).
- Dashboard, números conferidos no Neon (`SELECT`, `project_id`, `LIMIT`, só a barbearia de `qaBarbershopId`): "Agendamentos hoje" = contagem do dia de Brasília; "N restantes" = número de cards da aba Agendamentos; "Próximo agendamento" = primeira reserva com `date > agora` (hoje ou "dd/MM"); "Próximos 7 dias" = `agora <= date < agora + 7 dias`; "Serviços ativos" = contagem de `"BarbershopService"` com `active = true`; semana de seg a dom (contagem por dia e total); ranking do mês com **todos** os serviços (inclusive 0 e inativos, que levam o selo "Inativo"), por contagem e nome (`GROUP BY "serviceId"`).
- Dashboard, aba Agendamentos: não mostra reservas já concluídas; o horário atual (se dentro da grade) aparece "Em atendimento" e os futuros "Confirmado", em ordem crescente, com "QA Tester 2" e o preço de `priceAtBooking`; nenhum e-mail de cliente na tela. Áreas de scroll (Agendamentos e Serviços): 3 cards e meio, `overscroll-behavior: contain`, sem scrollbar, foco por Tab (`role="region"` com `aria-label`); "Ver agenda completa" é um link para `/panel/agenda`. Abas com `role="tablist"`/`tab` e setas do teclado.
- Dashboard, status: "Barbearia aberta" com "08:00 – 18:00" entre 08:00 e 17:59 e "Barbearia fechada" fora disso; **fechada não mostra** "Próximo horário livre" nem "Sem horários livres hoje" (RN-PA-34). Aberta, o próximo horário livre é o primeiro da grade depois de agora, antes de `closesAt` e sem reserva da barbearia hoje (conferir no Neon).
- Dashboard, escopo: `qa-owner` e `qa-barber` veem os mesmos números; uma reserva do qa1 em **outra** barbearia no mesmo dia não entra em nenhuma métrica.
- Dashboard, fuso: contextos Playwright com `timezoneId` `UTC` e `Asia/Tokyo` mostram números, horários e data do cabeçalho idênticos (cálculo no servidor, em Brasília).
- Dashboard, limpeza: depois de `qa:session -- --reset` a aba Agendamentos mostra o vazio ("Nenhum agendamento pendente hoje") ou só reservas reais, e as métricas caem de acordo. Repetir `--panel-fixtures` não duplica reservas.
- Agenda (RN-PA-39 a 52, ADR 0023; etapas 1 a 4), 390x844: o menu "Agenda" navega para `/panel/agenda`, fica com `aria-current="page"` e fecha o menu; "Ver agenda completa" do dashboard abre a mesma rota. `qa-owner` e `qa-barber` abrem a Agenda; qa1 (sem vínculo) é redirecionado para `/`.
- Agenda, altura: `document.scrollingElement.scrollHeight <= innerHeight` (o documento não rola); rolar a lista mantém fixos o header do painel e o topo da Agenda; a lista é `role="region"` com `aria-label` e `tabIndex=0`, sem scrollbar, e o fim da rolagem não passa ao documento. O dashboard e o Sheet do menu mantêm o visual e a altura do header (73px).
- Agenda, dia: sem `day` mostra hoje (mês, faixa seg a dom com `aria-current="date"`, resumo "N agendamentos · ddd, dd/MM"); hoje tem a linha do agora (horário de Brasília, antes da primeira reserva futura) e a lista abre rolada até ela; setas levam a `?day=` ± 7 (mesmo dia da semana), o Voltar do navegador retorna ao dia anterior, clicar num dia da faixa volta a lista ao topo; `?day=2026-02-30`, `?day=abc` e `?day=` mostram hoje sem erro; `?day=2030-01-07` funciona; dias fechados esmaecidos e clicáveis; sem "Novo", cadeado, chip nem nome de barbeiro. Conferir no Neon (`SELECT` com `LIMIT`) a lista do dia, a ordem, o status, a duração e a faixa de horário (RN-PA-42/44); `qa-owner` e `qa-barber` veem a mesma lista e reservas de outra barbearia não aparecem.
- Agenda, detalhes e cancelamento (RN-PA-48 a 52): tocar num card abre o Sheet de baixo com cliente, status, serviço, data por extenso, horário, duração e valor (`priceAtBooking` conferido no Neon), sem e-mail nem telefone; Esc, "Fechar" ou overlay fecham e devolvem o foco ao card; a lista mantém a rolagem.
- Agenda, cancelamento como `qa-owner` (antes `qa:session -- --panel-fixtures`): só reservas "Confirmado" mostram "Cancelar reserva" ("Em atendimento", "Concluído" e dias passados não); o AlertDialog mostra "Confirmar cancelamento?" e o aviso "O cliente não será avisado automaticamente..."; "Voltar" não apaga; "Confirmar" mostra "Cancelando...", toast "Reserva cancelada com sucesso!", fecha o Sheet, o card some, o resumo diminui 1 e o `SELECT count(*)` por `id` no Neon devolve 0.
- Agenda, `qa-barber`: nenhum Sheet mostra "Cancelar reserva"; chamar a action como BARBER devolve `FORBIDDEN` sem apagar (conferir pelo código ou pelo handler; o Neon mantém a reserva).
- Agenda, duas abas: cancelar a mesma reserva nas duas; a segunda recebe o toast "Esta reserva já foi cancelada.", o Sheet fecha e a lista atualiza (`NOT_FOUND`). `NOT_FUTURE` (reserva que já começou) conferido pelo código (`where` com `barbershopId` do vínculo e `date: { gt: new Date() }`) ou por Sheet aberto antes de a reserva começar.
- Agenda, efeitos do cancelamento: o dashboard (`/panel`) reflete a mudança; como `qa2` (dono da fixture) a reserva some de `/bookings` e o horário volta a ficar livre em `/barbershops/<qaBarbershopId>`; o cancelamento do cliente em `/bookings` segue como antes (RN-CA-01 a 08); **nenhum e-mail novo** em `.mail-outbox/`. A fixture apagada volta a ser criada ao rodar de novo `qa:session -- --panel-fixtures`.

- Serviços (RN-PA-53 a 59, ADR 0024; roteiro em 390x844), como `qa-owner`: `/panel/services` mostra os 7 serviços da Barbearia QA com preço, duração e status iguais ao Neon (`SELECT` filtrado por `qaBarbershopId`); subtítulo "7 serviços · ticket médio R$ X" com X = média de `price` dos ativos (`avg(price) ... WHERE active`); abas "Todos (7)", "Ativos (6)", "Inativos (1)" com os ativos primeiro em "Todos"; o inativo tem o selo "Inativo", opacidade reduzida e placeholder (sem imagem).
- Serviços, busca: "corte", "CORTE" e "córte" dão o mesmo resultado; os contadores das abas acompanham a busca; sem resultado, "Nenhum serviço encontrado". Sem overflow horizontal em 390 px e a página rola normalmente.
- Serviços, `qa-barber`: a tela abre sem "Novo" e sem "Editar". Sem vínculo (`qa1`), `/panel/services` redireciona para `/`; deslogado cai no proxy. O menu: "Serviços e preços" é link, com `aria-current="page"` na rota, e fecha o Sheet.
- Dashboard (Barbearia QA): "Serviços ativos" = 6 e o ranking lista os 7, com o selo "Inativo" no inativo. Agenda: o domingo da semana aparece fechado (RN-PA-42).
- Imagem opcional: `/barbershops/<outra barbearia>` e `/bookings` do `qa2` continuam renderizando as imagens; reserva de serviço sem imagem mostra o fallback do avatar, sem erro no console.
- `qa:session -- --reset`: restaura o catálogo-base da Barbearia QA (7 serviços, 1 inativo); rodar de novo não duplica nada.
- Página pública e inativos (RN-AG-14, RN-BU-01): `/barbershops/<qaBarbershopId>` mostra só os 6 serviços ativos, em ordem alfabética; "Relaxamento capilar" (inativo) não aparece. Serviço sem imagem (criado pelo OWNER na etapa 5) mostra o placeholder.
- Busca por serviço: pelo nome do serviço inativo ("Relaxamento"), a Barbearia QA não aparece (a menos que outra regra a encontre); "Barbearia QA" (título) a encontra.
- Reserva de serviço ativo como `qa1` continua igual (toast "Reserva concluída!", `priceAtBooking` gravado no Neon; horário ocupado dá "Este horário acabou de ser reservado...").
- Recusa de serviço inativo (RN-AG-13/15), E2E: `qa1` com o Sheet de reserva de um serviço aberto em outra aba; o OWNER desativa esse serviço (sem reservas futuras); `qa1` confirma e vê o toast "Este serviço não está mais disponível.", o Sheet fecha, o serviço some e o Neon não ganha reserva.
- Serviços, criar (RN-PA-60 a 70): como `qa-owner`, "Novo" abre o Sheet vazio (30 min, ativo ligado); validações ao sair do campo (nome com 1 e 61 caracteres, descrição vazia, preço "0", "0,00", "abc", "10,555", "10000", URL `http://utfs.io/x.png` e `https://example.com/x.png` com mensagem em português; "60", "60,5", "60.50" e URL vazia aceitos). Criar "Serviço QA <sufixo>" (R$ 55,50, 45 min, sem imagem, ativo): toast "Serviço criado!", card na lista e Neon com `price` 55.50, `durationMinutes` 45, `imageUrl` nulo, `active` true e `barbershopId` = `qaBarbershopId`; aparece em `/barbershops/<qaBarbershopId>` com placeholder e pode ser reservado como `qa1`.
- Serviços, editar: nome, preço, duração e URL `utfs.io` válida mostram "Serviço atualizado!"; lista, subtítulo (ticket médio), página pública e Neon refletem a mudança; busca e aba selecionadas se mantêm. Prévia: URL válida mostra a imagem; `utfs.io` inexistente mostra o placeholder com "Não foi possível carregar a imagem". Abrir "Editar" de um serviço, fechar e abrir outro: sem resíduo de valores.
- Serviços, nome duplicado: nome igual ao de outro serviço, só com maiúsculas trocadas, mostra "Já existe um serviço com esse nome." no campo e não grava.
- Serviços, desativar e reativar: sem reservas futuras, o card vai para "Inativos", "Serviços ativos" do dashboard cai 1, o ranking marca "Inativo", o serviço some da página pública e da busca por nome, e o Neon tem `active = false`; reativar faz o inverso. Com reservas futuras (fixtures), o switch fica desabilitado com o aviso e a contagem correta, e "Ver na Agenda" abre `/panel/agenda?day=<dia da próxima reserva>`.
- Serviços, corrida do bloqueio: abrir "Editar" de um serviço ativo sem reservas futuras (switch habilitado); em outra aba, como `qa1`, reservar esse serviço; de volta, desligar "Serviço ativo" e salvar: toast "Este serviço tem 1 reserva futura. Cancele-a na Agenda antes de desativar.", switch ligado e desabilitado com o aviso, Neon com `active = true`. Depois de cancelar as reservas futuras pela Agenda, a desativação funciona.
- Serviços, `qa-barber`: sem "Novo" nem "Editar"; a action como BARBER devolve `FORBIDDEN` sem gravar (por leitura de código ou handler; o Neon não muda). Id de serviço de outra barbearia na action de update devolve `NOT_FOUND` (leitura: o `FOR UPDATE` filtra por `barbershopId` do vínculo). O cancelamento pela Agenda (RN-PA-48 a 52) segue como antes do refactor para `getPanelActionAccess`.
- Serviços, `--reset`: `qa:session -- --reset` remove o "Serviço QA <sufixo>" (sem reservas), restaura os serviços-base editados e reativa o desativado: o Neon volta a 7 serviços na Barbearia QA, com 1 inativo.

**Sempre**
- `get_errors` do next-devtools sem erros novos.

## Migrations no banco real
Aplicar migration é passo do **usuário**, no terminal (`npx prisma migrate deploy` ou `migrate dev`); o QA e os agentes não aplicam. Migration já aplicada não se edita (checksum). Para conferir depois de aplicada:
- `npx prisma migrate status`: deve dizer "Database schema is up to date".
- `npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma`: "No difference detected" (sem drift).
- Neon (SELECT): `pg_indexes` filtrado por `tablename` para índices e contagens para conferir limpezas de dados.

## Comportamento esperado
O que cada fluxo deve fazer está em [`business-rules/`](business-rules/README.md). Divergência entre o código e a regra documentada é inconformidade (se a etapa mexe naquilo) ou issue no GitHub (https://github.com/HenriqueCoruqieri/fsc_barber/issues).

## Validação documental
Para etapas só de documentação ou de fluxo de agentes (sem código de `app/`), não há E2E nem `qa:session`. A validação confere:
- links relativos que abrem arquivos existentes;
- fidelidade ao código (`arquivo:linha` citados confirmam a regra);
- nada perdido em migrações de conteúdo (comparação com `git show HEAD:<arquivo>`);
- `tools:` dos agentes inalterado;
- `npm run lint` e `npx tsc --noEmit` sem mudanças fora de docs (o erro de lint em `prisma/seed.ts` é pré-existente, registrado em [#6](https://github.com/HenriqueCoruqieri/fsc_barber/issues/6)).

## Evoluções
- Specs `@playwright/test` versionados e, se desejado, um test runner (Vitest) para testes unitários.
- Branch Neon `qa` com dev server dedicado (`QA_DATABASE_URL`; o QA passaria sempre o `branchId` do branch `qa` nas chamadas ao `neon`).
- Injetar o cookie de sessão com `browser_cookie_set` do Playwright (se existir), no lugar de `browser_run_code_unsafe`.
