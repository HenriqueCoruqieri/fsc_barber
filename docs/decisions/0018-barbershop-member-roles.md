# 0018 — Papéis do painel por vínculo `BarbershopMember` (OWNER/BARBER)

- Status: aceita
- Data: 2026-12-08

## Contexto

O painel da barbearia (roadmap `barbershop-panel`) precisa distinguir o administrador (OWNER) do barbeiro (BARBER) e ligar cada um a uma barbearia. O app só tinha clientes (`User`). Cada pessoa terá no máximo uma barbearia por enquanto, e não há tela para gerenciar equipe nesta entrega.

## Decisão

- Enum `BarbershopRole { OWNER, BARBER }` e model `BarbershopMember { id, userId, barbershopId, role, createdAt }` (`prisma/schema.prisma:93-108`). `userId` é `@unique` (`prisma/schema.prisma:100`): **um vínculo por usuário**, então OWNER e BARBER são exclusivos. Índice em `barbershopId` (`prisma/schema.prisma:107`). FKs para `User` e `Barbershop` com `onDelete: Cascade`. Relações `User.barbershopMember` (`prisma/schema.prisma:51`) e `Barbershop.members` (`prisma/schema.prisma:78`).
- **O banco é a fonte de verdade da autorização.** O guard do painel (etapa seguinte) lê o vínculo a cada requisição. O `panelRole` que passará a existir na sessão JWT serve só para a UI (ex.: link "Painel") e nenhuma autorização o usa.
- **`barbershopId` sempre derivado do vínculo da sessão** nas ações do painel; nunca vem do cliente.
- **Vínculos são criados por script, sem tela por enquanto:** `npm run panel:link-member -- --email <e> --barbershop-id <uuid> --role OWNER|BARBER` (`prisma/panel-link-member.ts`). Só vincula conta já existente, valida a barbearia, faz upsert por `userId` (rodar de novo troca papel ou barbearia, sem duplicar) e imprime só `userId`, `barbershopId` e `role`. O `qa:session` cria `qa-owner` e `qa-barber` vinculados à Barbearia QA dedicada (UUID fixo; antes, à barbearia mais antiga; ver [ADR 0024](0024-panel-services-catalog.md)).
- Migration `20261208120000_panel_access`: só tabela e enum novos, sem backfill.

## Alternativas consideradas

- Enum de papel direto no `User`: não diz de qual barbearia a pessoa é, e obrigaria colunas anuláveis para clientes.
- Relação N:N (várias barbearias por pessoa): complexidade sem demanda atual; o `@unique` em `userId` pode ser relaxado depois por migration.
- Confiar no papel gravado no JWT para autorizar: o token só muda no login, e a revogação de acesso não valeria até expirar.

## Consequências

- Tirar ou trocar o vínculo vale já na requisição seguinte, porque o guard consulta o banco.
- Apagar a barbearia ou o usuário apaga o vínculo (cascade).
- Enquanto não há tela de equipe, tornar alguém admin ou barbeiro é uma operação de quem tem acesso ao banco (script).
- Suportar mais de uma barbearia por pessoa exigirá nova migration e novo ADR.
