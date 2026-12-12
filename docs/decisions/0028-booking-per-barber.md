# 0028 — Reserva por barbeiro: único `(barberId, date)`, elegibilidade e ordem de locks

- Status: aceita
- Data: 2026-12-12

## Contexto

O [ADR 0016](0016-booking-unique-per-barbershop.md) limitava a barbearia a uma reserva por horário (`@@unique([barbershopId, date])`), de forma provisória "até a agenda por barbeiro". Agora o cliente escolhe o barbeiro e cada barbeiro atende um horário por vez; a barbearia passa a atender tantos clientes por horário quantos barbeiros livres tiver. O 0016 é substituído por este ADR.

## Decisão

- **Conflito por barbeiro:** `Booking.barberId` (FK `User`, `RESTRICT`) e índice único `(barberId, date)` (`Booking_barberId_date_key`). O único `(barbershopId, date)` foi removido pela migration `20261212120000_drop_booking_barbershop_date_unique` e virou o índice não único `Booking_barbershopId_date_idx` (as consultas do painel continuam filtrando por barbearia e dia). `isSlotTakenError` reconhece os dois nomes de índice (`P2002`), e o `SLOT_TAKEN` passa a dizer "Este horário acabou de ser reservado com esse barbeiro. Escolha outro horário ou barbeiro.".
- **Elegibilidade em um só lugar:** `bookableBarberWhere(barbershopId)` (`app/_lib/bookable-barbers.ts`) é a fonte única: membro da barbearia com `takesBookings = true` e com senha ou `Account`. Convites pendentes (sem senha e sem `Account`) ficam de fora. Leitura (`getBookings`) e escrita (`createBooking`) usam o mesmo `where`.
- **Leitura:** `getBookings` devolve `{ barbers, busy }`: barbeiros só com id, nome, imagem e iniciais (nunca e-mail, telefone nem senha) e os horários ocupados por barbeiro, em horário de Brasília. Reservas antigas sem `barberId` são ignoradas. Um horário só aparece na grade se tiver pelo menos 1 barbeiro livre; a escolha do barbeiro é obrigatória, com pré-seleção quando só 1 está livre.
- **Escrita:** `barberId` é obrigatório no zod. A transação trava, **nesta ordem**, a linha do serviço (`FOR SHARE`, ADR 0024) e depois a linha do vínculo `BarbershopMember` do barbeiro naquela barbearia (`FOR SHARE`), e só então confere a elegibilidade e cria a reserva. Falha de elegibilidade devolve `BARBER_UNAVAILABLE` ("Este barbeiro não está mais disponível. Escolha outro.") como valor de retorno. O `FOR SHARE` no vínculo serializa a reserva com quem desliga "Atende clientes" ou remove o barbeiro (que precisam de `FOR UPDATE` ou apagam a linha).
- **UI após `SLOT_TAKEN` ou `BARBER_UNAVAILABLE`:** recarrega o dia, limpa o barbeiro e leva o foco aos barbeiros (ou aos horários, se o horário não tem mais barbeiro livre).

## Consequências

- **Risco conhecido (apontado no review) e correção prevista:** hoje `removeTeamMember` trava tokens → `User` sem travar antes o vínculo, enquanto o `createBooking` trava serviço → vínculo. Uma remoção concorrente com uma reserva do mesmo barbeiro pode formar um ciclo de locks; o Postgres aborta uma das transações (deadlock) e o usuário vê um erro genérico (`UNKNOWN` ou "Erro ao ..."). A correção fica para a etapa 5: travar primeiro o vínculo `FOR UPDATE`, depois os tokens e por último o `User` (a ordem do `setInitialPassword`, ADR 0026, não envolve o vínculo e não muda).
- A barbearia aceita várias reservas no mesmo horário, uma por barbeiro livre. Reservas antigas com `barberId` nulo continuam existindo (o seed as preencheu nas barbearias de demonstração) e não bloqueiam horários na grade.
- A duração do serviço ainda não bloqueia horários seguintes (fora de escopo).
- Barbearia sem barbeiro elegível mostra "Nenhum barbeiro disponível nesta barbearia" e não oferece horários.

## Alternativas consideradas

- Manter o único por barbearia: impediria 2 barbeiros de atender no mesmo horário.
- Validar a elegibilidade fora da transação: janela de corrida com "Atende clientes" desligado ou remoção do barbeiro.
- `barberId` opcional na reserva: a escolha do barbeiro é parte do produto; a nulidade só existe nas reservas antigas.
