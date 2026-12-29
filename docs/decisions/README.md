# Decisões (ADRs)

Registro das decisões técnicas relevantes do projeto, uma por arquivo (`NNNN-<slug-em-ingles>.md`), em ordem cronológica (0001 = mais antiga).

## Como funciona

- **Quando criar:** toda decisão técnica relevante (adotar ou trocar biblioteca, padrão, ferramenta ou convenção; mudar o fluxo de agentes). O agente `docs` cria o arquivo e atualiza a tabela abaixo.
- **Nunca apagar.** Decisão revertida vira status `substituída por NNNN`, e o novo ADR cita o antigo.
- Referências a "seção X do `rules.md`" em ADRs antigos são registro histórico.

## Template

```md
# NNNN — <título>

- Status: aceita | substituída por NNNN
- Data: AAAA-MM-DD

## Contexto

## Decisão

## Alternativas consideradas

## Consequências
```

## Índice

| Nº | Decisão | Status | Data |
|---|---|---|---|
| [0001](0001-multi-agent-workflow.md) | Fluxo de desenvolvimento multi-agente | aceita | 2026-11-23 |
| [0002](0002-reviewer-before-qa.md) | Agente reviewer antes do QA | aceita | 2026-11-23 |
| [0003](0003-avoid-useeffect-and-interface-props.md) | Evitar `useEffect` e tipar props com `interface` | aceita | 2026-11-23 |
| [0004](0004-mcp-servers.md) | Adoção dos servidores MCP (Neon remoto, modo só leitura) | aceita | 2026-11-24 |
| [0005](0005-mcp-based-testing.md) | Testes via MCP em vez de runner de testes | aceita | 2026-11-24 |
| [0006](0006-docs-folder-and-adrs.md) | Pasta docs/ com ADRs e separação rules.md × docs/ | aceita | 2026-11-24 |
| [0007](0007-github-issues-backlog.md) | Backlog e problemas conhecidos em GitHub Issues via MCP | aceita | 2026-11-25 |
| [0008](0008-credentials-login-with-bcryptjs.md) | Login por credenciais (Credentials provider) com bcryptjs | aceita | 2026-11-26 |
| [0009](0009-jwt-sessions.md) | Sessão JWT no lugar da sessão de banco | aceita | 2026-11-26 |
| [0010](0010-violet-as-primary-token.md) | Violeta como `--primary` do tema | aceita | 2026-11-27 |
| [0011](0011-booking-unique-service-date.md) | Unicidade de reserva por serviço e horário via índice único (provisória) | substituída por 0016 | 2026-11-30 |
| [0012](0012-email-sending-resend-and-outbox.md) | Envio de e-mail com Resend e caixa de saída local (`.mail-outbox/`) em dev | substituída por 0015 | 2026-11-30 |
| [0013](0013-auth-tokens-in-verification-token.md) | Tokens de verificação e redefinição na `VerificationToken` (hash SHA-256, uso único, rate limit no banco) | aceita | 2026-11-30 |
| [0014](0014-session-revocation-after-password-reset.md) | Revogação de sessões JWT após redefinir a senha (`authTime` × `passwordChangedAt`, fail-open) | aceita | 2026-11-30 |
| [0015](0015-configurable-email-provider-resend-or-smtp.md) | Provedor de e-mail configurável (`EMAIL_PROVIDER`: outbox, Resend ou SMTP com Nodemailer) e caixa de saída local em dev | aceita | 2026-12-01 |
| [0016](0016-booking-unique-per-barbershop.md) | Unicidade e disponibilidade de reserva por barbearia e horário (`@@unique([barbershopId, date])`, FK composta; provisória) | substituída por 0028 | 2026-12-01 |
| [0017](0017-live-search-on-home.md) | Busca ao vivo na home por `searchParams` + `router.replace`, com debounce no handler | aceita (parcialmente substituída por 0029) | 2026-12-04 |
| [0018](0018-barbershop-member-roles.md) | Papéis do painel por vínculo `BarbershopMember` (OWNER/BARBER), banco como fonte de verdade, vínculos por script | aceita | 2026-12-08 |
| [0019](0019-panel-access-authorization.md) | Autorização do painel: guard no banco (`requirePanelMember`), proxy otimista, `panelRole` só para UI e `/post-login` com `next` sanitizado | aceita | 2026-12-08 |
| [0020](0020-client-route-group.md) | Route group `(client)` para as páginas de cliente; root layout mínimo e rodapé só no layout do grupo | aceita | 2026-12-08 |
| [0021](0021-booking-price-snapshot-duration-opening-hours.md) | Preço na reserva (`priceAtBooking`), duração do serviço (`durationMinutes`) e horário de funcionamento por dia (`BarbershopOpeningHour`, só leitura por ora) | aceita (parcialmente substituída por 0035) | 2026-12-09 |
| [0022](0022-mobile-first-panel-dashboard.md) | Painel mobile first: dashboard com abas, áreas de scroll de 3,5 cards, `scrollbar-none` e gráficos em CSS sem biblioteca | aceita (parcialmente substituída por 0031) | 2026-12-09 |
| [0023](0023-panel-agenda.md) | Agenda do painel: tela de altura cheia (`--panel-header-height`), dia por `?day=` sem limite, `scrollIntoViewOnMount`, cancelamento de reserva futura pelo OWNER e actions do painel com retorno de código | aceita | 2026-12-09 |
| [0024](0024-panel-services-catalog.md) | Catálogo de serviços do painel: soft delete (`active`), imagem opcional com `ALLOWED_IMAGE_HOSTS` como fonte única, busca e abas no cliente, ticket médio dos ativos e Barbearia QA dedicada, bloqueio da desativação com `FOR UPDATE`/`FOR SHARE` e helper `getPanelActionAccess` | aceita | 2026-12-09 |
| [0025](0025-panel-barbershop-settings.md) | Configurações da barbearia no painel: `requireOwner()` (redirect do BARBER), formulário único com abas e Salvar transacional, telefones formatados comparados por dígitos e horário só para exibição | aceita (parcialmente substituída por 0035) | 2026-12-09 |
| [0026](0026-setup-token-and-first-access.md) | Token `setup` (5 dias, uso único) e primeiro acesso por convite em `/set-password`, só para conta sem senha e sem `Account`, com login automático (complementa o 0013) | aceita | 2026-12-10 |
| [0027](0027-panel-team.md) | Equipe do painel: pendente derivado do `User`, convite com classificação em transação, limite de 10 pendentes com `FOR UPDATE` e risco de `OTHER_BARBERSHOP` | aceita | 2026-12-10 |
| [0028](0028-booking-per-barber.md) | Reserva por barbeiro: único `(barberId, date)` no lugar do por barbearia (substitui o 0016), `bookableBarberWhere` como elegibilidade única, locks `FOR SHARE` serviço → vínculo e `BARBER_UNAVAILABLE` | aceita (parcialmente substituída por 0034) | 2026-12-12 |
| [0029](0029-live-search-on-barbershops.md) | Busca ao vivo também em `/barbershops` (`liveSearchPath`), Enter por `replace` ali e descarte do `service` ao digitar (substitui parcialmente o 0017) | aceita | 2026-12-14 |
| [0030](0030-client-booking-dto.md) | DTO `ClientBooking` mapeado no servidor (sem round-trip JSON) e `app/_data` sem `"use server"` | aceita | 2026-12-15 |
| [0031](0031-panel-dashboard-full-height.md) | Dashboard do painel em altura cheia: áreas ocupam o resto da tela, cards com altura natural e wrapper com `overflow-y-auto` para telas baixas (substitui parcialmente o 0022) | aceita | 2026-12-15 |
| [0032](0032-booking-duration-and-buffer-snapshot.md) | Duração e folga gravadas na reserva (`durationAtBooking`, `bufferAtBooking`) e `slotIntervalMinutes` por barbearia; complementa 0021 e 0028 e substitui parcialmente o 0024; ocupação por sobreposição e grade por barbearia | aceita (parcialmente substituída por 0033 e 0035) | 2026-12-16 |
| [0033](0033-booking-occupancy-without-buffer.md) | Ocupação do barbeiro sem folga: `[início, início + durationAtBooking)`, `bufferAtBooking` removida, `MAX_BOOKING_OCCUPANCY_MINUTES` = 240 (substitui parcialmente o 0032) | aceita | 2026-12-17 |
| [0034](0034-barber-before-time-in-booking.md) | Barbeiro antes do horário na reserva (dia → barbeiro → horário), "Sem horários", pré-seleção com 1 barbeiro com horários e `isBarberFreeAt` como fonte única (substitui parcialmente o 0028) | aceita | 2026-12-21 |
| [0037](0037-barber-services.md) | Serviços por barbeiro (`BarberService` por `BarbershopMember`, FKs compostas com cascade, backfill todos×todos, `bookableBarberWhere(barbershopId, serviceId?)`, padrão "todos fazem tudo" nas escritas); substitui a regra global "todo barbeiro faz todo serviço"; complementa 0028 e 0024 | aceita | 2026-12-22 |
| [0036](0036-helpers-folder.md) | Pasta `app/_helpers/` para helpers genéricos (sem domínio, sem import de servidor nem de `_lib`); `getInitials` extraído do painel; `image-url` e `utils` (`cn`) ficam em `_lib` | aceita | 2026-12-22 |
| [0035](0035-booking-grid-from-opening-hours.md) | Grade de reserva pelo horário de funcionamento (`BarbershopOpeningHour`): começa na abertura, fechamento exclusivo, serviço termina até o fechamento, dia fechado sem horários (substitui parcialmente 0021, 0025 e 0032) | aceita | 2026-12-21 |
| [0038](0038-panel-agenda-barber-scope.md) | Agenda por barbeiro: escopo por papel no servidor (BARBER vê só a própria; OWNER filtra por `?barber=<userId>` validado contra a lista do dia, sem erro), `PanelAccess` com `userId` e `memberId` e `href` prontos no DTO e chips de barbeiro como links na Agenda do OWNER; Dashboard do BARBER com dados próprios e `nextFreeBarbersLabel` ("com João e +N") no próximo horário livre do OWNER; complementa 0019, 0022, 0023, 0028 e 0031 | aceita | 2026-12-23 |
| [0039](0039-github-actions-ci.md) | CI com GitHub Actions (PR e push na `main`: resolução de dependências, `npm ci`, lint, typecheck e build; migrations e drift em Postgres descartável; sem segredos); complementa 0005 | aceita | 2026-12-23 |
| [0040](0040-nodemailer-peer-override.md) | `overrides` do `nodemailer` para o `next-auth` e `.npmrc` com `legacy-peer-deps=false`; complementa 0015 | aceita | 2026-12-23 |
| [0041](0041-pull-request-suggestion.md) | Sugestão de PR para entregas grandes: o arquiteto sugere (critério: migration, RN, ADR, auth, mais de uma etapa), a decisão é do usuário e só ele cria branch, faz push, abre o PR e faz o merge; arquiteto monta título e descrição no Modo PR (`pr.md`, padrão dos PRs #20 e #21); ordem CI verde → migration aplicada → merge commit, migration compatível com o código anterior; `/fix` na `main`; complementa 0039 e 0007 | aceita | 2026-12-24 |
| [0042](0042-booking-rules-per-barbershop.md) | Regras de agendamento por barbearia: 3 colunas em `Barbershop` (antecedência 60 min, janela 30 dias, prazo de cancelamento 120 min; sem tabela), `@default` do schema, `DEFAULT_*` e `qa-session` mudando juntos, fonte única em `booking-schedule.ts`, prazo só para o cliente e pelo valor atual, migration aditiva; complementa 0025 e 0035 | aceita | 2026-12-28 |
| [0043](0043-barbershop-closures.md) | Dias fechados por data: tabela `BarbershopClosure` (`@db.Date` só pelos helpers), horário efetivo como cruzamento (`getEffectiveDayHours`), sem sobreposição nem edição, reservas no período bloqueiam o salvar (só as que começam a partir de agora), locks `Barbershop FOR NO KEY UPDATE` → vínculos `FOR UPDATE`; complementa 0024, 0028, 0035 e 0042 | aceita | 2026-12-29 |
| [0044](0044-barber-time-blocks.md) | Bloqueio de horário por barbeiro: tabela `BarberTimeBlock` (`@db.Date`, FK composta em cascade), só pontual e sem edição, dentro do horário efetivo, reservas futuras bloqueiam o salvar, lock só do vínculo do barbeiro `FOR UPDATE` (sem ciclo com o fechamento); complementa 0028, 0032, 0038 e 0043 | aceita (parcial: etapas 1 e 2 de 3) | 2026-12-30 |
