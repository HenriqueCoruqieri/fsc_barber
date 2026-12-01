# 0015 — Provedor de e-mail configurável (Resend ou SMTP) e caixa de saída local em dev

- Status: aceita
- Data: 2026-12-01

Substitui o [0012](0012-email-sending-resend-and-outbox.md).

## Contexto

Sem domínio próprio, o Resend com o remetente de teste `onboarding@resend.dev` só entrega ao dono da conta (`validation_error` para os demais destinatários). Para enviar a verificação de e-mail e a redefinição de senha a endereços reais, é preciso outra via. Continua valendo que, em desenvolvimento e nos testes de QA, não se deve depender de provedor externo nem de endereços reais.

## Decisão

- Variável única `EMAIL_PROVIDER` (`outbox` | `resend` | `smtp`, lida com trim e sem diferenciar maiúsculas), em `app/_lib/email.ts` (`resolveProvider`, `:64-77`). `EMAIL_DELIVERY` foi removida: em dev, se estiver definida e `EMAIL_PROVIDER` não, só emite `console.warn` de migração e não liga envio nenhum.
- `sendEmail` mantém a assinatura (`{ to, subject, html, text, type, url }` → `Promise<{ ok: boolean }>`) e nunca lança (`:178-218`).
- **Dev** (`NODE_ENV !== "production"`): sempre grava em `.mail-outbox/<yyyyMMddTHHmmssSSS>-<verify|reset>-<destinatario>.json` (ignorada pelo git) e imprime uma linha com destinatário, assunto e arquivo. Padrão `outbox` (só grava); `resend` ou `smtp` enviam de verdade e continuam gravando. Falha do provedor não muda o resultado, que depende só da gravação no outbox.
- **Destinatários de teste em dev:** domínio `test` ou terminado em `.test` (RFC 2606, ex.: `@fsc-barber.test`) nunca recebe envio real, mesmo com provedor ligado (`isTestRecipient`, `:79-85`, usado em `:210`). Em produção nada muda.
- **Produção:** sem `EMAIL_PROVIDER` usa `resend`; `smtp` é permitido; `outbox` não grava nada em disco, loga erro genérico e devolve `{ ok: false }`. Valor inválido: `console.error` sem repetir o valor e `{ ok: false }` (em dev, resultado do outbox). Falha do provedor ou configuração incompleta devolve `{ ok: false }`. Produção nunca grava em disco (em serverless o disco é somente leitura e um arquivo com o link seria vazamento de credencial).
- **Resend** (`sendWithResend`, `:93-124`): como no 0012; exige `RESEND_API_KEY` e `EMAIL_FROM`.
- **SMTP** (`sendWithSmtp`, `:126-176`) com `nodemailer` na versão exata **10.6.1** (o pacote traz os próprios tipos; não há `@types/nodemailer`):
  - `SMTP_HOST` (padrão `smtp.gmail.com`), `SMTP_PORT` (padrão `465`, inteiro de 1 a 65535), `SMTP_USER` e `SMTP_PASS` obrigatórias; sem elas, `console.error` genérico e falha.
  - TLS por porta, sem variável explícita: na 465, TLS direto (`secure: true`); nas demais, STARTTLS obrigatório (`secure: false`, `requireTLS: true`).
  - Remetente: `EMAIL_FROM` (trim) se definida e não vazia; senão `"FSC Barber" <SMTP_USER>`. O Gmail reescreve o endereço do remetente para a conta autenticada.
  - Transporter criado a cada envio, sem pool (seguro em serverless), com timeouts de conexão 10 s, saudação 10 s e socket 15 s (o `resendVerificationEmail` espera o envio), `logger` e `debug` desligados, e `close()` num `finally`.
- **Logs:** nunca contêm link, token, destinatário em erro de provedor, `SMTP_USER`, `SMTP_PASS`, `error.message` nem `error.response`. Erro SMTP registra só `name` e, se for string, `code` (ex.: `EAUTH`, `ETIMEDOUT`): `[email] Falha no envio SMTP (<name>[, <code>])`. O console nunca imprime link ou token, para não aparecerem em `get_logs` do next-devtools.
- **Mantido do 0012:** `next.config.ts` com `logging.serverFunctions: false` e `logging.incomingRequests.ignore: [/[?&]token=/]` (o log de server functions imprimiria os argumentos de `verifyEmail`, `resetPassword` e `createUser`; efeito: o dev server não mostra chamadas de server functions, e mudanças no `next.config.ts` exigem reiniciar o dev server).

## Alternativas consideradas

- Manter `EMAIL_DELIVERY` ao lado de `EMAIL_PROVIDER`: duas chaves para uma decisão.
- Variáveis específicas do Gmail (`GMAIL_USER`/`GMAIL_APP_PASSWORD`): amarra a um provedor; o SMTP genérico com padrões do Gmail cobre o caso.
- `SMTP_SECURE` explícita: permite combinações inválidas de porta e TLS.
- Cliente SMTP próprio, sem biblioteca: inviável e arriscado (TLS, AUTH).
- Resend com domínio próprio verificado: resolve a entrega a qualquer destinatário e é o **caminho futuro** quando houver domínio; basta `EMAIL_PROVIDER=resend` e um `EMAIL_FROM` do domínio, sem mudança de código.
- `fetch` direto na API do Resend e Nodemailer em vez do SDK: ver 0012 (SDK mantido para o Resend).

## Consequências

- Nova dependência `nodemailer` (10.6.1 exata) e variáveis `EMAIL_PROVIDER`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` (README, `.env.example`, `rules.md`). `EMAIL_DELIVERY` removida: quem a usava troca por `EMAIL_PROVIDER=resend`.
- A senha de app do Google dá acesso à conta inteira: usar uma conta Gmail dedicada, com verificação em duas etapas, e nunca versionar `SMTP_PASS` (só no `.env`).
- Limite do Gmail de cerca de 500 destinatários por dia em conta pessoal; ultrapassar bloqueia o envio temporariamente.
- Hospedagens serverless podem bloquear SMTP de saída (a porta 25 quase sempre; 465 e 587 costumam funcionar). Conferir na hospedagem; sem SMTP viável, usar Resend com domínio.
- O `after()` fica limitado ao tempo máximo da função.
- O outbox em dev continua sendo a forma de o QA obter os links. Regra de leitura (`.claude/agents/qa.md`, `docs/testing.md`): o QA lê com `Read` só arquivos de `.mail-outbox/` com destinatário terminado em `@fsc-barber.test` (nome terminado em `@fsc-barber.test.json`), localizados com `Glob`, apenas para abrir a URL com `browser_navigate`; URL e token nunca vão para relatório, arquivo ou outra ferramenta (inclusive o Neon); leitura negada leva a `BLOCKED`. Como `*.test` nunca vai a envio real em dev, o QA roda com qualquer `EMAIL_PROVIDER` e nunca altera o `.env`.
- Em produção, falha de envio não quebra a ação do usuário: o chamador recebe `{ ok: false }` e o usuário pode pedir reenvio.
