# 0021 — Preço na reserva, duração do serviço e horário de funcionamento

- Status: aceita (parcialmente substituída por 0035: a grade de reserva passa a usar `BarbershopOpeningHour`)
- Data: 2026-12-09

## Contexto

O painel da barbearia (dashboard) vai mostrar agenda e faturamento. O preço do serviço pode mudar depois da reserva, então somar `BarbershopService.price` distorceria o histórico. Também faltam, no modelo, a duração do serviço e o horário de funcionamento por dia da semana, hoje fixo no código (RN-DI-01).

## Decisão

- **`Booking.priceAtBooking`** (`Decimal(10,2)`, obrigatório): snapshot do preço do serviço no momento da reserva, gravado por `createBooking` a partir de `service.price`. É a base do faturamento futuro. A migration preencheu as reservas existentes com o preço atual do serviço e depois tornou a coluna `NOT NULL`.
- **`BarbershopService.durationMinutes`** (`Int`, `@default(30)`): duração do serviço. A regra de valor (15 a 240, múltiplo de 15) será validada com zod na entrega 4 (edição de serviços); não há `CHECK` no banco.
- **`BarbershopOpeningHour`**: um registro por barbearia e dia da semana (`weekday` 0 a 6, `@@unique([barbershopId, weekday])`), com `opensAt` e `closesAt` em **minutos desde 00:00 de Brasília** (nulos = fechado). A migration criou 08:00 a 18:00 (480 a 1080) nos 7 dias de cada barbearia; o seed faz o mesmo. Nesta entrega os horários são **só leitura**: a grade de reserva continua fixa em 08:00 a 18:00 (RN-DI-01) e ainda não os usa.

## Consequências

- `priceAtBooking` é `Decimal`: ao cruzar para componente cliente vira string pela serialização JSON. Se o cliente passar a usá-lo, converter com `Number()` no servidor, como já é feito com `BarbershopService.price`.
- Qualquer novo ponto que crie `Booking` precisa informar `priceAtBooking`. O `prisma/qa-session.ts` (`--panel-fixtures`) e o seed já o fazem.
- Mudar o horário de funcionamento no banco ainda não altera a grade de reserva. Quando a grade passar a usá-lo, atualizar RN-DI-01 e a réplica da grade em `prisma/qa-session.ts`.
- Sem `CHECK` no banco, a regra da duração depende da validação na aplicação.

## Alternativas consideradas

- Calcular o faturamento pelo preço atual do serviço: muda retroativamente quando o preço é editado.
- Guardar o horário como `time`/texto: minutos inteiros simplificam comparação e evitam fuso no banco.
