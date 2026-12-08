# Painel da barbearia

Regras do vínculo de membros e papéis (entrega `panel-access`, etapa 1). Acesso ao painel, redirecionamentos e matriz de permissões entram nas etapas seguintes. Decisão: [ADR 0018](../decisions/0018-barbershop-member-roles.md).

- **RN-PA-01 — Papéis:** um membro é `OWNER` (admin) ou `BARBER`. `prisma/schema.prisma:81-84`.
- **RN-PA-02 — Um vínculo por usuário:** cada usuário tem no máximo um vínculo (uma barbearia e um papel); `OWNER` e `BARBER` são exclusivos. `prisma/schema.prisma:88`.
- **RN-PA-03 — Remoção em cascata:** apagar o usuário ou a barbearia apaga o vínculo. `prisma/schema.prisma:92-93`.
- **RN-PA-04 — Só conta existente é vinculada:** `panel:link-member` não cria conta nem barbearia. E-mail sem conta falha com "Usuário não encontrado; crie a conta pelo app antes."; barbearia inexistente falha com "Barbearia não encontrada.". Nada é gravado nesses casos e o exit code é 1. `prisma/panel-link-member.ts:50-68`.
- **RN-PA-05 — Vincular de novo troca, não duplica:** o script faz upsert por `userId`; repetir o comando com outro papel ou barbearia atualiza o vínculo existente. `prisma/panel-link-member.ts:70-75`.
- **RN-PA-06 — Entrada validada:** e-mail normalizado (trim e minúsculas), `--barbershop-id` uuid e `--role` `OWNER` ou `BARBER`; mensagens em português e exit code 1 em erro. `prisma/panel-link-member.ts:8-44`.
- **RN-PA-07 — Saída sem dados sensíveis:** o script imprime só `userId`, `barbershopId` e `role`. `prisma/panel-link-member.ts:77-87`.
