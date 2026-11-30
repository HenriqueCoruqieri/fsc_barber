# 0011 — Unicidade de reserva por serviço e horário via índice único (provisória)

- Status: aceita (provisória; será substituída quando existir agenda por barbeiro com duração de serviço)
- Data: 2026-11-30

## Contexto

Duas pessoas podiam reservar o mesmo serviço no mesmo horário: a checagem de disponibilidade (RN-DI-04) é só na tela e o `createBooking` não impedia a duplicidade (issue #1). O banco continha reservas duplicadas de um usuário de desenvolvimento.

## Decisão

- `@@unique([serviceId, date])` em `Booking` (`prisma/schema.prisma:96`). O banco garante o first-come, first-served: o primeiro a confirmar fica com o horário e o segundo recebe violação de unicidade (`P2002`).
- A unicidade é por serviço, igual à disponibilidade atual (RN-DI-04 e RN-DI-06).
- Migration `20261130120000_add_booking_service_date_unique`: apaga as duplicadas antes de criar o índice `Booking_serviceId_date_key`, mantendo a de `createdAt` mais antiga de cada grupo (desempate por `id`). Foram apagadas 4 linhas (2 grupos, todos de um usuário de desenvolvimento; total de 36 para 32).
- Reservas canceladas não conflitam: o cancelamento é `deleteMany` físico (RN-CA-06), então a linha deixa de ocupar o índice.
- Esta etapa muda só o schema; o tratamento de `P2002` e o novo contrato do `createBooking` são tratados nas etapas seguintes do plano e complementarão este ADR.

## Alternativas consideradas

- Transação `Serializable` sem constraint: depende de retry, é mais frágil e não protege escritas fora da action.
- "Hold" temporário do horário: mais complexo (expiração, estado extra); fica no backlog.
- Unicidade por barbearia com `barbershopId` desnormalizado em `Booking`: mudaria a regra RN-DI-06 (ocupação por serviço) sem definição de negócio.

## Consequências

- Provisória: quando existir agenda por barbeiro com duração de serviço (painel da barbearia), o conflito passa a ser sobreposição de intervalos, provavelmente por exclusion constraint ou checagem de sobreposição, e este ADR será substituído.
- Migrations já aplicadas não podem ser editadas (o checksum fica em `_prisma_migrations` e o `migrate dev` propõe reset); correções vão em nova migration.
- `prisma migrate dev --create-only` aborta em ambiente não interativo ao avisar do novo índice único. O arquivo foi escrito à mão a partir de `prisma migrate diff`.
- Aplicar migrations no banco real é passo do usuário no terminal (o classificador do modo auto bloqueia `migrate deploy`).
- Sem a tratativa de `P2002` na action, uma reserva duplicada aparece na UI como "Erro ao criar reserva" até a etapa seguinte.
