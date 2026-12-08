# Painel da barbearia

Regras do vínculo de membros e papéis (etapa 1) e do acesso ao painel e redirecionamentos (etapa 2) da entrega `panel-access`. A matriz de permissões por papel entra nas etapas seguintes. Decisões: [ADR 0018](../decisions/0018-barbershop-member-roles.md) e [ADR 0019](../decisions/0019-panel-access-authorization.md).

- **RN-PA-01 — Papéis:** um membro é `OWNER` (admin) ou `BARBER`. `prisma/schema.prisma:81-84`.
- **RN-PA-02 — Um vínculo por usuário:** cada usuário tem no máximo um vínculo (uma barbearia e um papel); `OWNER` e `BARBER` são exclusivos. `prisma/schema.prisma:88`.
- **RN-PA-03 — Remoção em cascata:** apagar o usuário ou a barbearia apaga o vínculo. `prisma/schema.prisma:92-93`.
- **RN-PA-04 — Só conta existente é vinculada:** `panel:link-member` não cria conta nem barbearia. E-mail sem conta falha com "Usuário não encontrado; crie a conta pelo app antes."; barbearia inexistente falha com "Barbearia não encontrada.". Nada é gravado nesses casos e o exit code é 1. `prisma/panel-link-member.ts:50-68`.
- **RN-PA-05 — Vincular de novo troca, não duplica:** o script faz upsert por `userId`; repetir o comando com outro papel ou barbearia atualiza o vínculo existente. `prisma/panel-link-member.ts:70-75`.
- **RN-PA-06 — Entrada validada:** e-mail normalizado (trim e minúsculas), `--barbershop-id` uuid e `--role` `OWNER` ou `BARBER`; mensagens em português e exit code 1 em erro. `prisma/panel-link-member.ts:8-44`.
- **RN-PA-07 — Saída sem dados sensíveis:** o script imprime só `userId`, `barbershopId` e `role`. `prisma/panel-link-member.ts:77-87`.
- **RN-PA-08 — Quem acessa o painel:** só quem tem vínculo `BarbershopMember` (OWNER ou BARBER) e não está `unverified`. A checagem lê o banco a cada requisição, no layout e em cada página; sem acesso, redireciona para `/`. Trocar ou remover o vínculo vale na requisição seguinte. `app/_data/get-panel-access.ts:16-47`; `app/panel/layout.tsx:7-10`; `app/panel/page.tsx:5-7`.
- **RN-PA-09 — Conta não verificada não entra:** conta com senha (`password` não nula) e `emailVerified` nulo tem status `unverified` e é barrada em `/panel`; contas Google são isentas (mesma regra de RN-AU-10). `app/_data/get-panel-access.ts:29-36`.
- **RN-PA-10 — Proxy é filtro otimista:** `/panel/:path*` sem token JWT redireciona para `/`; o proxy não checa papel nem vínculo, que são decididos por RN-PA-08. `proxy.ts:5-16`.
- **RN-PA-11 — Redirecionamentos da Home:** membro com acesso `ok` que abre `/` vai para `/panel`; membro `unverified` permanece na Home e vê o aviso "E-mail não verificado" (RN-AU-10); quem não é membro vê a Home normal. `app/page.tsx:38-39`.
- **RN-PA-12 — `/post-login`:** membro com acesso `ok` vai para `/panel`; os demais vão para o `next` sanitizado, ou `/` se ausente ou rejeitado. `app/post-login/page.tsx:36-41`.
- **RN-PA-13 — Sanitização do `next` (open redirect):** vira `/` o `next` vazio, com caractere de controle (inclui TAB e quebras de linha), que não começa com `/`, que começa com `//` ou contém `\`, ou cuja normalização por `URL` (origem fixa) mude a origem ou resulte em caminho que começa com `//` ou contém `\` (ex.: `/..//evil.com`). Caminho, query e hash válidos são preservados. `app/post-login/page.tsx:11-34`.
- **RN-PA-14 — `panelRole` só para UI:** o papel na sessão (`session.user.panelRole`) não autoriza nada; pode ficar desatualizado até o próximo login. `app/_lib/auth.ts:112-145`.
- **RN-PA-15 — Rótulos dos papéis:** `OWNER` aparece como "Admin" e `BARBER` como "Barbeiro". `app/_constants/panel.ts:3-6`; `app/panel/page.tsx:15`.
