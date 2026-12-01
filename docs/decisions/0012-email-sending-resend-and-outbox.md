# 0012 — Envio de e-mail com Resend e caixa de saída local em dev

- Status: substituída por [0015](0015-configurable-email-provider-resend-or-smtp.md)
- Data: 2026-11-30

## Contexto

Verificação de e-mail e recuperação de senha (ADR 0008 deixou fora de escopo) exigem enviar links por e-mail. Em desenvolvimento e nos testes de QA não se deve depender de um provedor externo nem de endereços reais.

## Decisão

- Biblioteca `resend` (SDK oficial, tipado). `sendEmail` (`app/_lib/email.ts`) recebe `{ to, subject, html, text, type, url }`, devolve `{ ok: boolean }` e nunca lança.
- Fora de produção (`NODE_ENV !== "production"`): grava o e-mail em `.mail-outbox/<yyyyMMddTHHmmssSSS>-<verify|reset>-<destinatario>.json` (ignorada pelo git, `.gitignore`) e imprime **uma linha** no console com destinatário, assunto e nome do arquivo (`app/_lib/email.ts:63-75`). `RESEND_API_KEY` é opcional e ignorada.
- Em produção com `RESEND_API_KEY` e `EMAIL_FROM`: envia pelo Resend.
- Envio real opcional em dev: com `EMAIL_DELIVERY=resend` (valor sem diferenciar maiúsculas e ignorando espaços; e `RESEND_API_KEY` e `EMAIL_FROM`), `sendEmail` envia pelo Resend também fora de produção e continua gravando no `.mail-outbox/` (`app/_lib/email.ts:59-77`). Sem a variável, o comportamento acima não muda. Se faltar chave ou remetente em dev, loga o erro e o resultado depende só da gravação no outbox; em produção, `{ ok: false }`.
- Em produção sem `RESEND_API_KEY` ou `EMAIL_FROM`: não envia **nem grava em disco**; só `console.error` genérico, sem link, e devolve `{ ok: false }` (`app/_lib/email.ts:82-87`). Em serverless o sistema de arquivos é somente leitura, e um arquivo com o link seria vazamento de credencial.
- O console nunca imprime link nem token, para não aparecerem em `get_logs` do next-devtools. Erros do Resend vão para `console.error` só com o nome do erro (`email.ts:98-108`).
- Sem domínio verificado, o remetente de teste `onboarding@resend.dev` só entrega ao e-mail do dono da conta Resend; outros destinatários exigem domínio verificado (configuração fora do escopo).

## Alternativas consideradas

- `fetch` direto em `https://api.resend.com/emails` (uns 15 linhas, sem dependência): descartada em favor do SDK tipado e mantido pelo provedor.
- Nodemailer + SMTP: exige servidor SMTP e mais configuração; sem ganho para o projeto.
- Gravar no outbox também em produção sem chave: descartada pelo risco descrito acima.

## Consequências

- Nova dependência `resend` e variáveis `RESEND_API_KEY` e `EMAIL_FROM` (README e `.env.example`).
- O outbox em dev é também a forma de o QA obter os links. Regra de leitura (`.claude/agents/qa.md`, `docs/testing.md`): o QA lê com `Read` só arquivos de `.mail-outbox/` com destinatário terminado em `@fsc-barber.test` (nome terminado em `@fsc-barber.test.json`), localizados com `Glob`, apenas para abrir a URL com `browser_navigate`; URL e token nunca vão para relatório, arquivo ou outra ferramenta (inclusive o Neon); leitura negada leva a `BLOCKED`, sem `Bash cat`/`type`, `get_logs` nem `file://`. É segura porque os tokens são de teste, de uso único, curtos, só de dev e de contas `@fsc-barber.test`; o `qa:session -- --reset` os apaga.
- Para token e senhas não aparecerem no log do dev server (RN-AU-17), `next.config.ts` define `logging.serverFunctions: false` (o log de server functions imprimiria os argumentos de `verifyEmail`, `resetPassword` e `createUser`) e `logging.incomingRequests.ignore: [/[?&]token=/]` (esconde GETs de `/verify-email?token=` e `/reset-password?token=`). Efeito: o dev server deixa de mostrar chamadas de server functions, o que reduz a observabilidade de todas as actions em dev. Mudanças no `next.config.ts` exigem reiniciar o dev server.
- `EMAIL_DELIVERY` é variável opcional nova (README, `.env.example`, `rules.md`). Com ela, o outbox deixa de ser garantia de "nada sai da máquina": em dev, os e-mails de contas reais são entregues. Sem domínio verificado, o remetente de teste `onboarding@resend.dev` só entrega ao e-mail da conta Resend; o QA continua usando só destinatários `@fsc-barber.test` e não deve ativá-la.
- Em produção, falha de envio não quebra a ação do usuário: o chamador recebe `{ ok: false }` e o usuário pode pedir reenvio.
