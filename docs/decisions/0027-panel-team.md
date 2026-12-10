# 0027 — Equipe do painel: pendente derivado, convite e limite com lock

- Status: aceita (completa; entrega `panel-team`, etapas 1 a 5).
- Data: 2026-12-10

## Contexto

A tela Barbeiros (`/panel/team`, exclusiva do `OWNER`) lista a equipe e deixa convidar barbeiros. Convite cria conta sem senha, e é preciso evitar convites em excesso e corridas.

## Decisão

- **Pendente derivado do `User`, sem coluna de status:** um membro está pendente quando o `User` não tem senha (`password IS NULL`) e não tem `Account`. Ativo é o resto. A validade do convite vem do token `setup:<email>` em `VerificationToken` (ADR 0026). O card do menu conta só BARBER ativos (RN-PA-23).
- **Telefone no vínculo:** `BarbershopMember.phone` (`TEXT` nulo, gravado formatado como em [ADR 0025](0025-panel-barbershop-settings.md)), porque o telefone é do papel na barbearia e não da conta.
- **Convite (`inviteTeamMember`):** segue o padrão do painel (`getPanelActionAccess({ ownerOnly: true })`, zod, retorno por código, `barbershopId` só do vínculo). A classificação roda numa `db.$transaction` que começa com `SELECT 1 FROM "Barbershop" WHERE "id" = $1 FOR UPDATE` (`tx.$queryRaw` em template):
  - e-mail de **pessoa nova**: cria `User` sem senha e o vínculo BARBER, e envia o e-mail `setup`;
  - **cliente existente** (com senha ou `Account`) sem vínculo: é vinculado na hora, com o nome da conta, e recebe só o e-mail informativo `team-added`;
  - **órfão** (conta sem senha e sem `Account`, sem vínculo): reaproveitado, com o nome atualizado, e recebe o e-mail `setup`;
  - e-mail que já é membro desta barbearia: `ALREADY_MEMBER`; de outra: `OTHER_BARBERSHOP` (um `User` tem no máximo um vínculo, RN-PA-02).
  Uma violação de unicidade (`P2002`) numa corrida é reclassificada nesses dois códigos. O envio acontece **depois** da transação; falha de envio devolve `emailSent: false` e o convite fica criado (o OWNER usa "Reenviar").
- **Limite de 10 pendentes por barbearia**, contados dentro da transação, serializados pelo `FOR UPDATE` na linha da `Barbershop`: dois convites simultâneos não passam do limite. O vínculo de cliente existente não conta (não fica pendente).
- **Uma action só para remover e cancelar (`removeTeamMember`):** o OWNER não é removível (`FORBIDDEN`). Ativo perde só o vínculo e o `User` fica; pendente tem os tokens `setup` revogados e apagados, o vínculo removido e o `User` apagado só se nunca foi usado (sem senha, sem `Account`, sem reservas). A transação trava primeiro as linhas de `verification_tokens` do `setup:<email>` e depois a do `User`, a mesma ordem do `setInitialPassword` (ADR 0026), evitando deadlock; a classificação "pendente" é refeita sob o lock, para não apagar um `User` que acabou de definir a senha.
- **Reenviar convite (`resendTeamInvite`):** só para pendentes (`NOT_PENDING`); reaproveita `sendTeamSetupEmail`, então valem o rate limit de 60 s (`RATE_LIMITED`) e a revogação do token anterior; `EMAIL_FAILED` revalida a página porque o token novo já existe.
- **Editar telefone (`updateTeamMemberPhone`):** qualquer membro da barbearia, inclusive o OWNER; `updateMany` por `id` e `barbershopId` do vínculo (`NOT_FOUND` para outra barbearia).
- **`FOR UPDATE` mantido** no lock do convite por decisão do usuário. Alternativa registrada: `FOR NO KEY UPDATE`, menos restritivo com leituras que fazem `FOR KEY SHARE` na `Barbershop` (FKs de `BarbershopMember` e `Booking`), sem mudar a serialização entre convites.

## Consequências

- **Risco aceito:** o código `OTHER_BARBERSHOP` revela ao OWNER que o e-mail pertence a outra barbearia (RN-PA-87).
- Convidar não verifica o e-mail antes de criar a conta: um e-mail errado cria um convite pendente que expira em 5 dias.
- Convite pendente impede o cadastro normal com o mesmo e-mail (issue #14).
- Remover um membro ativo mantém a conta (ele volta a ser só cliente) e não revoga sessões JWT já abertas; o painel autoriza pelo vínculo no banco a cada requisição (ADR 0019), então o acesso cai na requisição seguinte.
- Cancelar um convite apaga o `User` nunca usado, o que libera o e-mail para o cadastro normal.
- Limitação conhecida (issue #15): depois de remover ou cancelar, o foco do teclado vai para o `body`.

## Alternativas consideradas

- Coluna de status no vínculo: duplicaria o que já se deduz da conta e podia divergir dela.
- Contar pendentes sem lock: dois convites simultâneos passariam do limite.
- Exigir que o convidado se cadastre antes: mais passos e depende da pessoa achar o cadastro.
- Enviar o e-mail dentro da transação: manteria o lock durante a chamada de rede.
