# 0024 — Catálogo de serviços do painel: soft delete, imagem opcional e Barbearia QA

- Status: aceita (completa; entrega `panel-services`, etapas 1 a 5).
- Data: 2026-12-09

## Contexto

A tela "Serviços e preços" (`/panel/services`) precisa de serviços desativáveis e de imagem opcional. A FK composta de `Booking` para `BarbershopService` é `RESTRICT` ([ADR 0016](0016-booking-unique-per-barbershop.md)), então um serviço com reservas não pode ser apagado. Além disso, a partir desta entrega o QA edita dados da barbearia, o que não deve ocorrer nas barbearias do seed.

## Decisão

- **Soft delete por `BarbershopService.active`** (`Boolean @default(true)`, `prisma/schema.prisma`): migration `20261209121324_add_service_active_and_optional_image` (`ADD COLUMN "active" ... DEFAULT true`). Os serviços existentes ficam todos ativos. Não há exclusão física pelo painel.
- **Imagem opcional:** `BarbershopService.imageUrl` passa a `String?` (mesma migration). Sem imagem, `ServiceImage` (`app/_components/service-image.tsx`) mostra um placeholder (ícone em `bg-muted`); o `BookingItem` usa `imageUrl ?? undefined` para o fallback do `Avatar`.
- **Hosts de imagem com fonte única:** `ALLOWED_IMAGE_HOSTS` (`app/_constants/images.ts`, hoje só `utfs.io`) gera o `images.remotePatterns` de `next.config.ts` (com `protocol: "https"`) e alimenta `isAllowedImageUrl` (`app/_lib/image-url.ts`, sem imports de servidor), que exige `https:` e host exatamente igual a um da lista. Adicionar um host é mudar só a constante.
- **Busca e abas no cliente:** o servidor entrega a lista completa da barbearia (pequena) e `PanelServicesList` filtra na renderização, com input controlado, sem RHF, debounce nem ida ao servidor ([ADR 0017](0017-live-search-on-home.md) cobre só a busca que monta query string). Normalização NFD e contadores das abas refletem a busca.
- **Ticket médio só dos ativos:** média simples do `price` dos serviços ativos, calculada no servidor (`buildPanelServicesSummary`); "—" sem ativo. No dashboard, "Serviços ativos" conta só os ativos e o ranking lista todos, com o selo "Inativo".
- **Lock do lado da reserva (etapa 3):** o `createBooking` lê o serviço e cria a reserva numa transação interativa (`db.$transaction`) que começa com `SELECT 1 FROM "BarbershopService" WHERE "id" = $1 FOR SHARE`, via `tx.$queryRaw` em template (nunca `Unsafe`). Depois faz `findUnique` (`barbershopId`, `price`, `active`) e `booking.create` no mesmo `tx`; serviço inativo devolve `SERVICE_UNAVAILABLE` como valor de retorno. A página pública e a busca por serviço (`services.some`) passam a considerar só serviços ativos, e a página lista por nome. O `FOR SHARE` é a metade da serialização com a desativação: A outra é o `FOR UPDATE` na edição (próximo item).
- **Desativação bloqueada por reservas futuras (etapa 5):** `updatePanelService` roda em `db.$transaction` e começa com `SELECT "active" FROM "BarbershopService" WHERE "id" = $1 AND "barbershopId" = $2 FOR UPDATE` (`tx.$queryRaw` em template). Só depois, se o serviço passa de ativo a inativo, conta as reservas com `date > agora` e devolve `HAS_FUTURE_BOOKINGS` com a contagem; o Sheet também avisa e desabilita o switch quando já há reservas futuras. `FOR UPDATE` e `FOR SHARE` (do `createBooking`) são incompatíveis: se a desativação pega o lock primeiro, a reserva espera e vê `active = false` (recusada); se a reserva pega primeiro, a desativação espera e conta a reserva nova (recusada). **O FK de `Booking` sozinho não basta:** ele usa `FOR KEY SHARE`, que não conflita com o `UPDATE` de uma coluna que não é chave (`active`).
- **Padrão das actions do painel:** `getPanelActionAccess({ ownerOnly })` (`app/_data/get-panel-access.ts`) lê a sessão por `getSession()` (`UNAUTHENTICATED`), chama `getPanelAccess()` e confere o papel do banco (`FORBIDDEN`), sem nunca redirecionar; devolve `{ ok: true, access }` com `barbershopId` e papel. `cancelPanelBooking`, `createPanelService` e `updatePanelService` usam esse helper, que complementa o [ADR 0023](0023-panel-agenda.md). O `requireOwner()` com redirect (guard de página) foi adiado: nenhuma página desta entrega é exclusiva do OWNER (o BARBER vê Serviços em leitura); entra na entrega 5 do roadmap (Barbearia).
- **Barbearia QA dedicada** (consequência para o [ADR 0018](0018-barbershop-member-roles.md)): o `qa:session` passa a criar a "Barbearia QA" (UUID fixo `5a1c0000-0000-4000-8000-000000000000`, catálogo-base de 7 serviços com 1 inativo e sem imagem, horários de segunda a sábado, domingo fechado) e a vincular `qa-owner` e `qa-barber` a ela, em vez da barbearia mais antiga. O `qaBarbershopId` do JSON é esse UUID, e a exceção do `panel:link-member` segue presa a ele. O `--reset` restaura o catálogo-base. Detalhes em [testing.md](../testing.md).

## Consequências

- Reservas existentes de serviço inativo continuam válidas e aparecem normalmente em `/bookings` e na Agenda.
- Fixtures do QA (`--panel-fixtures`) usam só serviços ativos.
- "Barbearia QA" aparece na listagem pública do banco de dev (risco aceito, necessário para testar o filtro público nas próximas etapas).
- O `qa-session.ts` replica as constantes (sem imports de `app/`, limitação do ts-node ESM).
- A duração alterada vale para as reservas existentes (sem snapshot de duração; fica para o `barber-schedule`) — **substituído parcialmente pelo [ADR 0032](0032-booking-duration-and-buffer-snapshot.md)**: a duração agora é gravada na reserva (`durationAtBooking`) e editar o serviço não afeta as existentes; o preço fica preservado em `priceAtBooking`.
- Reativar serviço é sempre permitido; para desativar, o OWNER cancela antes as reservas futuras pela Agenda.

## Risco aceito

- **Corrida de nome duplicado:** a unicidade do nome por barbearia (sem diferenciar maiúsculas) é checada na aplicação, sem lock nem índice; duas criações simultâneas do mesmo nome pelo OWNER podem gravar duplicado. Alternativas futuras: `pg_advisory_xact_lock(hashtext(barbershopId))` na transação, ou índice único em `("barbershopId", lower("name"))` (exigiria migration e limpar duplicatas existentes).

## Alternativas consideradas

- Exclusão física de serviço: impossível com reservas (FK `RESTRICT`) e perderia histórico.
- Cancelar em massa as reservas ao desativar: fora de escopo, decisão de negócio do OWNER.
- Lista de hosts duplicada em `next.config.ts` e na validação: risco de divergência entre o que o zod aceita e o que o `next/image` renderiza.
- Busca de serviços no servidor por `searchParams`: viagem de rede sem ganho para um catálogo pequeno.
- Usar a barbearia mais antiga do seed para o QA editar: a edição alteraria dados reais de desenvolvimento.
