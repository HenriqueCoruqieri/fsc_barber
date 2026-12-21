# 0034 — Barbeiro antes do horário na reserva

- Status: aceita
- Data: 2026-12-21

## Contexto

No [ADR 0028](0028-booking-per-barber.md) o sheet de reserva seguia dia → horário → barbeiro: a faixa de barbeiros mostrava só os livres no horário escolhido, e com apenas 1 livre ele vinha pré-selecionado. O usuário observou que o cliente normalmente já tem um barbeiro de confiança, então a ordem natural é escolher o barbeiro e ver os horários dele.

## Decisão

- **Ordem dia → barbeiro → horário.** O calendário continua no topo. Escolhido o dia, a faixa mostra **todos** os barbeiros elegíveis daquele dia; os horários ficam ocultos (com a dica "Escolha um barbeiro para ver os horários.") até a escolha do barbeiro, e então aparecem só os livres dele durante toda a duração do serviço (`[t, t + serviceDurationMinutes)`, sem folga, ADR 0033).
- **Sem "Sem preferência":** a escolha do barbeiro continua obrigatória e não há atribuição automática.
- **"Sem horários":** o barbeiro sem nenhum horário livre no dia aparece na faixa com esse rótulo, **não é selecionável** (`aria-disabled`, mas focável e anunciado como "<nome>, sem horários"; o clique só anuncia o motivo).
- **Pré-seleção** quando exatamente 1 barbeiro do dia tem horários (substitui a regra do 0028, "só 1 livre no horário"), com anúncio "<nome> selecionado automaticamente.".
- **Troca de barbeiro:** o dia continua e os horários são recalculados sem nova busca (as ocupações de todos os barbeiros do dia já estão carregadas); o horário escolhido é mantido se o novo barbeiro estiver livre nele, senão é limpo com o anúncio "O horário X não está livre com <nome>. Escolha outro.". **Troca de dia:** o horário é limpo e o barbeiro é mantido se tiver horários no novo dia.
- **Erros ao confirmar:** `SLOT_TAKEN`, `PAST_DATE` e `OUTSIDE_SCHEDULE` recarregam o dia e mantêm o barbeiro se ele seguir na lista com horários (foco nos horários); senão limpam o barbeiro e levam o foco à faixa. `BARBER_UNAVAILABLE` limpa barbeiro e horário e leva o foco à faixa. A recarga é descartada se o usuário trocou de dia.
- **Fonte única por barbeiro** em `app/_lib/booking-barbers.ts`: `isBarberFreeAt(availability, barberId, time)` (usa `overlaps`) e `getBarberTimeList(availability, day, barberId)` (grade da barbearia sem os horários passados de hoje e só com os livres do barbeiro); `useDayBookings` expõe `barbers` com `hasTimes` e `getTimesForBarber`. Sem `useEffect`.
- **Privacidade e backend inalterados:** nome e foto dos barbeiros só chegam pelo `getBookings`, que exige sessão (RN-DI-07). Sem mudança em `getBookings`, `createBooking`, schema ou migration.

## Alternativas consideradas

- Barbeiro antes do dia: exigiria a lista de barbeiros antes de escolher o dia (pela página pública ou por uma action ao abrir o sheet), expondo nome e foto a visitantes.
- "Sem preferência" com atribuição automática: fora de escopo.

## Consequências

- Substitui parcialmente o 0028 na ordem da UI e na pré-seleção; o resto (único `(barberId, date)`, elegibilidade, locks) segue valendo.
- `getFreeBarbersAt` (agora implementado com `isBarberFreeAt`) ficou **sem uso** no código e permanece no arquivo; remover era uma sugestão pendente do reviewer. **Resolvido:** o helper foi removido de `booking-barbers.ts`.
- O tipo `DayBarber` era declarado em `app/_hooks/use-day-bookings.ts`. **Resolvido:** `DayBarber` agora fica em `app/_lib/booking-barbers.ts`, ao lado de `BookingBarber`.
- Caso raro conhecido: numa troca rápida de dia antes do carregamento terminar, o barbeiro "anterior" usado para mantê-lo vem da renderização atual e pode se perder. **Resolvido:** `ServiceItem` guarda o barbeiro em `pendingBarberRef` durante a troca de dia, então ele é restaurado e anunciado mesmo com duas trocas rápidas (sem `useEffect`).
