# 0016 — Unicidade e disponibilidade de reserva por barbearia e horário (provisória)

- Status: substituída por [0028](0028-booking-per-barber.md) (era provisória, até existir a agenda por barbeiro)
- Data: 2026-12-01

## Contexto

O [ADR 0011](0011-booking-unique-service-date.md) garantia um horário por **serviço**, então dois serviços diferentes da mesma barbearia podiam ser reservados no mesmo horário (issue #11). A barbearia atende um cliente por horário, e a disponibilidade exibida (RN-DI-04/RN-DI-06) também era por serviço.

## Decisão

- `@@unique([barbershopId, date])` em `Booking` (`prisma/schema.prisma:137`), índice `Booking_barbershopId_date_key`. O índice `Booking_serviceId_date_key` foi removido, porque a unicidade por barbearia já o cobre. O banco continua garantindo o first-come, first-served (`P2002` para quem perde).
- `Booking.barbershopId` desnormalizado (`prisma/schema.prisma:129`), com duas FKs:
  - composta `(serviceId, barbershopId)` → `BarbershopService(id, barbershopId)` (`Booking_serviceId_barbershopId_fkey`), apoiada em `@@unique([id, barbershopId])` em `BarbershopService` (`prisma/schema.prisma:121`, índice `BarbershopService_id_barbershopId_key`): impede que a coluna desnormalizada discorde da barbearia do serviço;
  - simples `barbershopId` → `Barbershop.id` (`Booking_barbershopId_fkey`).
  - Ambas `ON DELETE RESTRICT ON UPDATE CASCADE` (iguais à antiga `Booking_serviceId_fkey`).
- O servidor sempre deriva a barbearia do serviço e nunca a recebe do cliente: `createBooking` lê `barbershopService.findUnique({ select: { barbershopId } })` antes do `create` (`app/_actions/create-booking.ts:68-81`) e `getBookings` faz o mesmo e filtra por `barbershopId` (`app/_actions/get-bookings.ts:36-53`). O zod continua só com `serviceId` e `date`.
- Serviço inexistente: `SERVICE_NOT_FOUND` no `createBooking` (consulta prévia); o `P2003` da corrida (serviço apagado entre a leitura e a gravação) continua tratado por `isServiceNotFoundError`, que reconhece `Booking_serviceId_barbershopId_fkey` por conter `serviceId`. Em `getBookings`, serviço inexistente devolve `[]`.
- `isSlotTakenError` passa a conferir `barbershopId` + `date` ou o nome `Booking_barbershopId_date_key` (`app/_lib/booking-errors.ts:3,12-25`).
- Contrato do `createBooking` mantido (`{ error; code } | { success: true }`, `code: "SLOT_TAKEN"`). A mensagem de `SLOT_TAKEN` ficou neutra: "Este horário acabou de ser reservado. Escolha outro horário." (`app/_constants/booking.ts:26`), pois o conflito pode ser com outro serviço.
- Migration `20261201180000_booking_unique_per_barbershop` (escrita à mão a partir de `prisma migrate diff`): `ADD COLUMN` nulo, backfill pelo serviço, `DELETE` das duplicadas por `("barbershopId", "date")` (mantém a de `createdAt` mais antiga, desempate por `id`, mesmo padrão do ADR 0011), `SET NOT NULL`, remoção da FK e do índice antigos, criação dos índices e das duas FKs. Foram apagadas 4 reservas de usuários de desenvolvimento (3 grupos; total de 41 para 37).

## Alternativas consideradas

- Só a FK simples `barbershopId` → `Barbershop`, sem a composta: nada impediria uma reserva com `barbershopId` diferente da barbearia do serviço, quebrando a unicidade silenciosamente.
- Trigger no banco para preencher ou validar `barbershopId`: lógica escondida fora do schema do Prisma, mais difícil de versionar e testar; a FK composta dá a mesma garantia de forma declarativa.
- Lock ou transação (`Serializable`) sem constraint: depende de retry e não protege escritas fora da action.
- Índice parcial só para reservas futuras: complexidade sem ganho, já que o cancelamento é `deleteMany` físico (RN-CA-06) e reservas passadas não conflitam com novas.

## Consequências

- Provisória: o caminho definitivo é a agenda por barbeiro com duração do serviço (painel da barbearia), em que o conflito vira sobreposição de intervalos por barbeiro, provavelmente por exclusion constraint com `tstzrange`. Este ADR será substituído então.
- Sem índice começando por `serviceId` em `Booking`, apagar um `BarbershopService` faz varredura da tabela na checagem RESTRICT (apontado pelo reviewer). Irrelevante no volume atual; `@@index([serviceId, barbershopId])` numa migration futura resolve.
  - **Nota (obsoleta):** a consequência `@@index([serviceId, barbershopId])` ficou obsoleta. Desde o [ADR 0024](0024-panel-services-catalog.md) o serviço não é apagado, só desativado, e as consultas usam `Booking_barbershopId_date_idx`. Não houve migration, por decisão do usuário.
- Reservas e serviços continuam impedindo apagar o serviço ou a barbearia (RESTRICT).
- Na tela, um horário reservado para qualquer serviço da barbearia some da lista de todos os serviços dela (RN-DI-04); horários de outras barbearias não mudam.
- Migrations já aplicadas não são editadas; aplicar migrations no banco real é passo do usuário (`npx prisma migrate deploy`, com o dev server parado).
