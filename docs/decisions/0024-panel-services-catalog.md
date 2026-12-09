# 0024 — Catálogo de serviços do painel: soft delete, imagem opcional e Barbearia QA

- Status: aceita (parcial). Esta versão cobre a etapa 2 da entrega `panel-services` (modelo, imagem, leitura e Barbearia QA). O bloqueio da desativação por reservas futuras, os locks de linha e o helper de action do painel entram na etapa 5 e serão acrescentados a este ADR.
- Data: 2026-12-09

## Contexto

A tela "Serviços e preços" (`/panel/services`) precisa de serviços desativáveis e de imagem opcional. A FK composta de `Booking` para `BarbershopService` é `RESTRICT` ([ADR 0016](0016-booking-unique-per-barbershop.md)), então um serviço com reservas não pode ser apagado. Além disso, a partir desta entrega o QA edita dados da barbearia, o que não deve ocorrer nas barbearias do seed.

## Decisão

- **Soft delete por `BarbershopService.active`** (`Boolean @default(true)`, `prisma/schema.prisma`): migration `20261209121324_add_service_active_and_optional_image` (`ADD COLUMN "active" ... DEFAULT true`). Os serviços existentes ficam todos ativos. Não há exclusão física pelo painel.
- **Imagem opcional:** `BarbershopService.imageUrl` passa a `String?` (mesma migration). Sem imagem, `ServiceImage` (`app/_components/service-image.tsx`) mostra um placeholder (ícone em `bg-muted`); o `BookingItem` usa `imageUrl ?? undefined` para o fallback do `Avatar`.
- **Hosts de imagem com fonte única:** `ALLOWED_IMAGE_HOSTS` (`app/_constants/images.ts`, hoje só `utfs.io`) gera o `images.remotePatterns` de `next.config.ts` (com `protocol: "https"`) e alimenta `isAllowedImageUrl` (`app/_lib/image-url.ts`, sem imports de servidor), que exige `https:` e host exatamente igual a um da lista. Adicionar um host é mudar só a constante.
- **Busca e abas no cliente:** o servidor entrega a lista completa da barbearia (pequena) e `PanelServicesList` filtra na renderização, com input controlado, sem RHF, debounce nem ida ao servidor ([ADR 0017](0017-live-search-on-home.md) cobre só a busca que monta query string). Normalização NFD e contadores das abas refletem a busca.
- **Ticket médio só dos ativos:** média simples do `price` dos serviços ativos, calculada no servidor (`buildPanelServicesSummary`); "—" sem ativo. No dashboard, "Serviços ativos" conta só os ativos e o ranking lista todos, com o selo "Inativo".
- **Barbearia QA dedicada** (consequência para o [ADR 0018](0018-barbershop-member-roles.md)): o `qa:session` passa a criar a "Barbearia QA" (UUID fixo `5a1c0000-0000-4000-8000-000000000000`, catálogo-base de 7 serviços com 1 inativo e sem imagem, horários de segunda a sábado, domingo fechado) e a vincular `qa-owner` e `qa-barber` a ela, em vez da barbearia mais antiga. O `qaBarbershopId` do JSON é esse UUID, e a exceção do `panel:link-member` segue presa a ele. O `--reset` restaura o catálogo-base. Detalhes em [testing.md](../testing.md).

## Consequências

- Reservas existentes de serviço inativo continuam válidas e aparecem normalmente em `/bookings` e na Agenda.
- Fixtures do QA (`--panel-fixtures`) usam só serviços ativos.
- "Barbearia QA" aparece na listagem pública do banco de dev (risco aceito, necessário para testar o filtro público nas próximas etapas).
- O `qa-session.ts` replica as constantes (sem imports de `app/`, limitação do ts-node ESM).
- O filtro público, a recusa de reserva de serviço inativo, o bloqueio da desativação, os locks e o helper `getPanelActionAccess` ainda não existem; serão registrados aqui quando implementados.

## Alternativas consideradas

- Exclusão física de serviço: impossível com reservas (FK `RESTRICT`) e perderia histórico.
- Cancelar em massa as reservas ao desativar: fora de escopo, decisão de negócio do OWNER.
- Lista de hosts duplicada em `next.config.ts` e na validação: risco de divergência entre o que o zod aceita e o que o `next/image` renderiza.
- Busca de serviços no servidor por `searchParams`: viagem de rede sem ganho para um catálogo pequeno.
- Usar a barbearia mais antiga do seed para o QA editar: a edição alteraria dados reais de desenvolvimento.
