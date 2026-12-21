# 0025 — Configurações da barbearia no painel: `requireOwner()`, formulário único e horário só para exibição

- Status: aceita (parcialmente substituída por 0035: o horário deixa de ser só para exibição)
- Data: 2026-12-09

## Contexto

A tela "Barbearia" (`/panel/barbershop`) é a primeira página do painel exclusiva do `OWNER`: o `BARBER` não tem item no menu e não deve ler nem editar os dados. Ela edita dados públicos (nome, endereço, descrição, imagem, telefones) e o horário de funcionamento (`BarbershopOpeningHour`), sem migration. A grade de reserva do cliente continua fixa ([RN-DI-01](../business-rules/availability.md)).

## Decisão

- **`requireOwner()` como guard de página exclusiva do OWNER** (`app/_data/get-panel-access.ts`), complementando o [ADR 0019](0019-panel-access-authorization.md): chama `requirePanelMember()` (deslogado cai no proxy; não membro ou `unverified` vai para `/`) e, com papel diferente de `OWNER`, faz `redirect("/panel")`. Devolve o acesso com `barbershopId` e `role`. A leitura (`getPanelBarbershopSettings`) também o chama. O menu escondendo o item não substitui o guard. Nas actions segue valendo `getPanelActionAccess({ ownerOnly: true })` ([ADR 0024](0024-panel-services-catalog.md)), que devolve código em vez de redirecionar.
- **Formulário único com abas e Salvar transacional:** um `useForm` (RHF + zod, schema compartilhado em `app/_lib/panel-barbershop-schemas.ts`) cobre as abas Dados e Horários, mantidas montadas (`forceMount`), e um só "Salvar alterações". A action `updatePanelBarbershopSettings` valida com o mesmo schema e grava `barbershop.update` e 7 `upsert` de horário numa `db.$transaction`: ou tudo ou nada. Com erro em aba oculta, o `onInvalid` troca para a primeira aba com erro e foca o campo, sem `useEffect`. Regras e Fechados são cartões "Em breve".
- **Telefones gravados formatados, comparados por dígitos:** a digitação é livre (`inputMode="tel"`, sem máscara nem biblioteca); a validação normaliza para dígitos, exige 10 ou 11 e rejeita repetidos pelos dígitos. A gravação é formatada ("(11) 3456-7890" ou "(11) 98877-1020"), igual aos dados existentes, então a página pública, o `PhoneItem` e o `booking-item` não mudam.
- **Horário só para exibição até o `barber-schedule`:** o horário (passos de 15 min, fechamento depois da abertura, `null`/`null` para fechado) aparece no Dashboard, na Agenda e na tela, mas não altera a grade nem as reservas.
- **Imagem obrigatória:** `Barbershop.imageUrl` é `NOT NULL`; a URL passa por `isAllowedImageUrl` ([ADR 0024](0024-panel-services-catalog.md)). A prévia reutiliza `PanelServiceImagePreview` com props generalizadas.
- **Revalidação:** `revalidatePath("/panel", "layout")` mais as rotas públicas afetadas (`/(client)/barbershops/[id]` e `/(client)/barbershops` com `"page"`, `/bookings` e `/`).

## Consequências

- Toda página nova exclusiva do OWNER chama `requireOwner()` (convenção no `rules.md`).
- **Risco aceito:** um dia marcado como fechado ainda aceita reservas do cliente, porque a grade é fixa; resolve-se no `barber-schedule`. Mudar horários não bloqueia nem altera reservas existentes.
- **Risco aceito:** dois OWNERs salvando ao mesmo tempo: vale a última gravação, sem lock (não há interação com `createBooking`).
- As barbearias do seed têm o mesmo telefone duas vezes; o OWNER delas precisa corrigir para salvar.
- Valores de horário do banco fora dos passos de 15 min seriam recusados ao salvar (`INVALID`); hoje não ocorrem.
- Mudar o nome reflete na próxima renderização no card do menu, na busca por título e na página pública.

## Alternativas consideradas

- Guard só por esconder o item do menu: não protege a rota aberta pela URL.
- Um "Salvar" por aba: permitiria salvar Dados e perder Horários, e duplicaria a barra de ação.
- Telefones gravados só com dígitos ou com máscara no input: exigiria mudar a exibição existente ou adicionar biblioteca.
- Aplicar o horário à grade de reserva agora: fora de escopo (`barber-schedule`).
- Unicidade de nome da barbearia: fora de escopo.
