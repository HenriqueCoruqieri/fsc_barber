# 0014 — Revogação de sessões JWT após redefinir a senha

- Status: aceita
- Data: 2026-11-30

## Contexto

Com sessão JWT (ADR [0009](0009-jwt-sessions.md)) não há como invalidar no servidor um cookie já emitido, e ele dura 30 dias. Depois de redefinir a senha, as sessões abertas (possivelmente de quem a roubou) precisam cair. O `iat` do JWT não serve para comparar: o NextAuth v4 o regrava a cada re-encode do token.

## Decisão

Revogar por comparação de datas no callback `jwt` (`app/_lib/auth.ts:95-120`):

- **`authTime`:** claim gravada com `Date.now()` só quando há `user` (login) e preservada nos re-encodes (`app/_lib/auth.ts:96`); tipada por module augmentation de `next-auth/jwt` (`app/_lib/auth.ts:12-16`). O `qa:session` também a inclui (`prisma/qa-session.ts:157`).
- **`User.passwordChangedAt`:** gravada pela action `resetPassword` (`app/_actions/reset-password.ts:50`), na mesma transação que troca a senha.
- **Checagem:** em toda leitura de sessão com `token.sub`, uma query (`findUnique` selecionando só `passwordChangedAt`). Lança `Error("SESSION_REVOKED")` se o usuário não existe ou se `passwordChangedAt` existe e `authTime` está ausente ou é menor (`app/_lib/auth.ts:98-117`). Tokens anteriores à claim, de contas que nunca redefiniram a senha, continuam válidos.
- **Efeito do `throw`:** em `/api/auth/session` o NextAuth captura o erro, limpa o cookie e responde sessão nula (`node_modules/next-auth/core/routes/session.js:86-89`). Em `getServerSession` de Server Components e actions o resultado é `null`, mas o cookie só é limpo na próxima chamada do `SessionProvider` ao `/api/auth/session`.
- **Log esperado:** o NextAuth registra `JWT_SESSION_ERROR` (com `SESSION_REVOKED`) quando uma sessão revogada é usada. Não é bug; ver `docs/testing.md`.
- **Fail-open (decisão do usuário):** se a consulta ao banco falhar, o callback loga um erro genérico (`"[auth] Falha ao verificar a revogação da sessão."`, sem token, e-mail nem id) e devolve o token, mantendo a sessão (`app/_lib/auth.ts:99-108`). Só a consulta está no `try/catch`; o `throw` de revogação não é capturado.

## Alternativas consideradas

- Aceitar as sessões antigas até expirarem: descartada; a redefinição de senha não protegeria quem teve a conta tomada.
- Voltar à sessão de banco: inviável com o Credentials provider no NextAuth v4 (ADR 0009).
- **Fail-closed** (lançar quando o banco falha): descartada. Uma oscilação do Neon deslogaria todos os usuários.
- Comparar com `iat`: descartada, pois é regravado a cada re-encode.

## Consequências

- **Risco aceito:** durante uma falha do banco, uma sessão revogada continua válida; a revogação volta a valer na primeira leitura bem-sucedida.
- Custo de uma query leve por leitura de sessão (`getServerSession`, `/api/auth/session`, `useSession`). Uma sugestão em aberto é deduplicar por request com `cache` do React se pesar.
- Um bug no callback `jwt` derruba todas as sessões, então a regressão de login (senha e Google) é obrigatória a cada mudança ali.
- Usar uma sessão revogada gera `JWT_SESSION_ERROR` no log do servidor.
- Usuário apagado também perde a sessão (`!record`).
- O ADR 0009 continua valendo (sessão JWT); este o complementa.
