# 0037 — Serviços por barbeiro (`BarberService`)

- Status: aceita (etapa 1, banco e escritas padrão, implementada; edição no Sheet de serviço e filtro de mensagem na reserva nas etapas 2 e 3)
- Data: 2026-12-22

## Contexto

Até aqui valia a decisão global "todo barbeiro faz todo serviço": a elegibilidade ([ADR 0028](0028-booking-per-barber.md)) só olhava `takesBookings` e senha ou `Account`. A entrega 5 do roadmap `barber-schedule` permite que cada serviço tenha a lista de barbeiros que o realizam. Esta decisão **substitui** a regra global do roadmap e **complementa** o 0028 (elegibilidade) e o [0024](0024-panel-services-catalog.md) (catálogo e locks).

## Decisão

- **Tabela `BarberService`** (`prisma/schema.prisma:116-125`): `memberId`, `serviceId`, `barbershopId`, chave primária `(memberId, serviceId)` e índice em `serviceId`. O vínculo é por `BarbershopMember`, não por `User`.
- **FKs compostas com `onDelete: Cascade`:** `(memberId, barbershopId)` → `BarbershopMember(id, barbershopId)` e `(serviceId, barbershopId)` → `BarbershopService(id, barbershopId)`. O banco garante que membro e serviço são da mesma barbearia; remover o membro ou o serviço apaga as linhas. Para apoiar a primeira FK, `BarbershopMember` ganhou `@@unique([id, barbershopId])` (`schema.prisma:112`; o do serviço já existia).
- **Migration `20261222120000_barber_services`:** cria a tabela e o índice único, e preenche (**backfill todos×todos**) com todos os membros (inclusive OWNER e convites pendentes) contra todos os serviços (inclusive inativos) da mesma barbearia, o que preserva o comportamento anterior. Foi escrita via `prisma migrate diff` mais edição manual do `INSERT` do backfill e aplicada com `prisma migrate deploy`, porque `migrate dev --create-only` recusa rodar em ambiente não interativo.
- **Elegibilidade com fonte única:** `bookableBarberWhere(barbershopId, serviceId?)` (`app/_lib/bookable-barbers.ts`) acrescenta `barberServices: { some: { serviceId } }` quando recebe o serviço. `getBookings` e `createBooking` passam o `serviceId`; o Dashboard continua sem serviço ("algum barbeiro livre"). No `createBooking`, barbeiro que não faz o serviço recebe `BARBER_UNAVAILABLE`.
- **Padrão "todos fazem tudo"** nas escritas que criam membro ou serviço, para a nova tabela não deixar ninguém sem serviço:
  - serviço novo (`createPanelService`) recebe uma linha para todos os membros da barbearia, em transação, travando os vínculos com `FOR SHARE ORDER BY "id"` depois de criar o serviço (uma FK violada por remoção concorrente, P2003, devolve `INVALID`);
  - membro novo (`inviteTeamMember`, convite e cliente existente) recebe os serviços **ativos** na mesma transação, depois do vínculo; o vínculo ainda não é visível a outras transações, então a FK nos serviços não forma ciclo com a edição de serviço;
  - `prisma/panel-link-member.ts` cria as linhas que faltam (`skipDuplicates`) para os serviços ativos e, ao trocar de barbearia, apaga antes as linhas do vínculo antigo;
  - `prisma/seed.ts` e `prisma/qa-session.ts` garantem todos os membros × todos os serviços da barbearia (`createMany` com `skipDuplicates`).
- **Ordem de locks:** a criação de reserva não muda (serviço `FOR SHARE`, vínculo `FOR UPDATE`). As escritas da lista de barbeiros de um serviço seguem serviço → vínculos, com os vínculos travados `FOR SHARE` em ordem de `id`.

## Alternativas consideradas

- Vínculo por `User` (cruzaria barbearias): descartado.
- Tabela de exclusão (opt-out): descartada.
- Nada por padrão (quem ninguém marcar não atende): descartado.
- Permitir remover o barbeiro com reservas futuras do serviço: será bloqueado na etapa 3.
- Esconder da página pública o serviço sem barbeiro: fora de escopo.
- Editar também pela tela Equipe: inverteria a ordem de locks; fica só no Sheet de serviço.

## Consequências

- A faixa de barbeiros do cliente e o `createBooking` passam a depender do serviço (RN-DI-11, RN-AG-16).
- Scripts `seed`, `qa:session` e `panel:link-member` mudaram de comportamento (ver `docs/testing.md`).
- Ainda **não** implementado (etapas 2 e 3): `memberIds` no schema zod do serviço, seção "Barbeiros que realizam" no Sheet, bloqueio `BARBER_HAS_FUTURE_BOOKINGS`, exigência de pelo menos 1 barbeiro e a mensagem "Nenhum barbeiro realiza este serviço no momento".
