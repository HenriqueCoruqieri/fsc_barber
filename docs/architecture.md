# Arquitetura

Visão curta de como as peças se encaixam. Convenções de código ficam no [`rules.md`](../rules.md); comportamento de negócio em [`business-rules/`](business-rules/README.md).

## Modelo de dados
Fonte: `prisma/schema.prisma` (7 entidades).

- `User` 1-N `Booking`.
- `Barbershop` 1-N `BarbershopService`.
- `BarbershopService` 1-N `Booking`.
- `Account`, `Session` e `VerificationToken` são as tabelas do NextAuth; `Account` e `Session` pertencem a `User` com `onDelete: Cascade`.

Observações:
- `Booking` tem índice único `(serviceId, date)` (`Booking_serviceId_date_key`, `prisma/schema.prisma:96`): um serviço não tem duas reservas no mesmo horário; provisório, ver [ADR 0011](decisions/0011-booking-unique-service-date.md).
- Ids `cuid` nas tabelas do NextAuth e em `User`; `uuid` em `Barbershop`, `BarbershopService` e `Booking`.
- `BarbershopService.price` é `Decimal(10,2)` e é convertido para `number` antes de ir ao cliente (componentes cliente não recebem `Decimal`).
- `Account`, `Session` e `VerificationToken` são mapeadas para nomes minúsculos (`accounts`, `sessions`, `verification_tokens`); as de domínio e `User` não (`"Booking"` e `"User"` entre aspas no SQL).
- `User.password` (`String?`, hash bcrypt; nula em contas Google) é omitida em toda query pelo `db` (`omit` global em `app/_lib/prisma.ts:3-4`); só o `authorize` a lê.
- `User.passwordChangedAt` (`DateTime?`): data da última redefinição de senha; base da revogação de sessões (callback `jwt`, [ADR 0014](decisions/0014-session-revocation-after-password-reset.md)). `VerificationToken.createdAt` (`created_at`, default `now()`) alimenta o rate limit, e há índice em `verification_tokens(token)` (`@@index([token])`). Os tokens ficam como hash SHA-256 com `identifier` `verify:<email>` ou `reset:<email>`: [ADR 0013](decisions/0013-auth-tokens-in-verification-token.md).
- Colunas de credencial (`accounts.access_token`, `refresh_token`, `id_token`, `sessions.session_token`, `verification_tokens.token`, `"User".password`) nunca são consultadas: ver "Uso do MCP do Neon" na seção 3 do `rules.md`.

## Autenticação
- NextAuth v4 com providers Google e Credentials (e-mail e senha, hash bcryptjs), `PrismaAdapter` e **sessão JWT** (cookie `next-auth.session-token`; a tabela `sessions` não recebe mais linhas). Config em `app/_lib/auth.ts`. ADRs [0008](decisions/0008-credentials-login-with-bcryptjs.md) e [0009](decisions/0009-jwt-sessions.md).
- `secret` vem de `NEXTAUTH_SECRET`, obrigatória para o app e para o `qa:session`.
- O `authorize` valida com `signInSchema` (`app/_lib/auth-schemas.ts`; mensagens e códigos em `app/_constants/auth.ts`). Conta Google sem senha lança `GOOGLE_ACCOUNT`; os demais erros retornam `null`.
- O callback `signIn` bloqueia o login Google quando o e-mail já tem cadastro com senha (redireciona para `/?authError=google-conflict`). Não há vínculo de contas.
- O callback `jwt` (`app/_lib/auth.ts:95-120`) grava `token.authTime` no login (claim tipada por module augmentation de `next-auth/jwt`) e, em toda leitura de sessão com `token.sub`, consulta `User.passwordChangedAt`: lança `SESSION_REVOKED` se o usuário não existe ou se `authTime` é anterior a `passwordChangedAt` (sessão nula; `/api/auth/session` limpa o cookie, `getServerSession` em RSC e actions só devolve `null`). Se a consulta falhar, mantém a sessão (fail-open). ADR [0014](decisions/0014-session-revocation-after-password-reset.md).
- O callback `session` preenche `user.id` com `token.sub`.
- Regras: [`business-rules/auth.md`](business-rules/auth.md).
- O servidor lê a sessão com `getServerSession(authOptions)`; o cliente com `useSession`.
- O `SignInDialog` (`app/_components/sign-in-dialog.tsx`) tem as abas "Entrar" (`SignInForm`, `signIn("credentials", { redirect: false })`) e "Cadastrar" (`SignUpForm`), com o botão Google nas duas; é aberto pelo `SidebarSheet` e pelo `ServiceItem`. O cadastro valida no cliente e chama a action `createUser`; em sucesso faz `signIn("credentials", { redirect: false })` com os mesmos dados (login automático), mostra o toast, fecha o dialog e dá `router.refresh()`. `/api/auth/signin` continua disponível.
- `createUser` (`app/_actions/create-user.ts`) é uma action pública (cria a conta, ainda não há sessão): revalida a entrada (`input: unknown`) com `signUpSchema`, bloqueia e-mail já existente (mensagem própria para conta Google), trata `P2002` como e-mail já cadastrado, grava a senha com bcrypt custo 10 e devolve `{ error; field?: "email" } | { success: true }` (`field: "email"` nos erros de e-mail já cadastrado, para o formulário mostrar a mensagem no campo), sem lançar erro nem devolver a senha.
- Actions de verificação e recuperação (todas devolvem objetos e nunca lançam; regras RN-AU-10 a 17 em [`business-rules/auth.md`](business-rules/auth.md)):
  - `requestPasswordReset` (pública, resposta sempre genérica), `resetPassword` (pública, exige token; troca a senha e grava `passwordChangedAt` numa transação), `verifyEmail` (pública, exige token; consome o token e marca `emailVerified` na mesma transação) e `resendVerificationEmail` (exige sessão; age só sobre o próprio usuário).
  - `after()` de `next/server` roda trabalho depois da resposta: em `createUser` (envio do e-mail de verificação) e em `requestPasswordReset` (busca do usuário e envio, para o tempo de resposta não revelar se o e-mail existe). A chamada fica num `try/catch` e falhas só vão para o log.
  - `app/_data/get-auth-token-status.ts` (`getAuthTokenStatus(type, token)`: `"valid"` ou `"invalid"`, só leitura) e `app/_data/get-email-verification-status.ts` (`getEmailVerificationRequired()`: `true` para a sessão com senha e `emailVerified` nulo) são usadas pelas páginas abaixo (`getEmailVerificationState()` devolve `"anonymous" | "required" | "verified"`, com `cache()`).
  - `app/_data/get-session.ts`: `getSession = cache(() => getServerSession(authOptions))`, deduplica a leitura da sessão dentro da mesma requisição (home e `getEmailVerificationState`).
- Páginas (Server Components, `searchParams` como `Promise`; `token` repetido usa o primeiro valor): `/forgot-password` (`ForgotPasswordForm`), `/reset-password?token=` (`ResetPasswordForm`; valida com `getAuthTokenStatus`; ao concluir abre o `SignInDialog`) e `/verify-email?token=` (`VerifyEmailConfirm`; o GET só valida, o consumo é no clique do botão). As duas com token exportam `metadata` com `referrer: "no-referrer"` e `robots: { index: false, follow: false }`. Link inválido: `InvalidLinkCard`, com o conteúdo do estado passado como `children` pela página (no `/verify-email`, `ResendVerificationButton` quando a conta precisa verificar).
- Componentes: `EmailVerificationAlert` (aviso na home, só renderiza se `required`) e `ResendVerificationButton` (usa `resendVerificationEmail`, toast e `router.refresh()`). O link "Esqueci minha senha" fica no `SignInForm`. No `SignInDialog`, o login Google usa `callbackUrl: "/"` em `/verify-email` e `/reset-password` e a página atual nas demais.
- `app/_lib/focus-on-mount.ts`: `focusOnMount`, callback ref que dá foco ao nó ao montar (títulos de resultado e de link inválido, com `tabIndex={-1}`), sem `useEffect`.
- `next.config.ts` define `logging.serverFunctions: false` e `incomingRequests.ignore: [/[?&]token=/]` para o token e as senhas não irem ao log de dev (ADR [0015](decisions/0015-configurable-email-provider-resend-or-smtp.md), herdado do 0012).
- A home (`app/page.tsx`) lê `?authError=` e mostra o `AuthErrorAlert` no servidor (conflito Google × conta com senha) e o `EmailVerificationAlert`.
- As sessões de teste são criadas por `npm run -s qa:session`: ver [`testing.md`](testing.md).

## Fluxo de reserva
`app/barbershops/[id]/page.tsx` (Server Component) → `ServiceItem` (cliente) → `getBookings` (server action de leitura chamada do cliente) → `createBooking` → `revalidatePath`. As regras estão em [`business-rules/booking.md`](business-rules/booking.md) e [`business-rules/availability.md`](business-rules/availability.md).

`createBooking(input: unknown)` (`app/_actions/create-booking.ts`) não lança erro e devolve `{ error: string; code: BookingErrorCode } | { success: true }`, no padrão do `createUser`. Ordem: sessão → zod (`serviceId` uuid, `date` data) → data passada → grade (`isWithinBookingSchedule`) → `db.booking.create`; no `catch`, `P2002` do índice vira `SLOT_TAKEN`, `P2003` da FK de `serviceId` vira `SERVICE_NOT_FOUND` e o resto `UNKNOWN`. No sucesso, `revalidatePath("/")` e `revalidatePath("/bookings")`.
- Códigos, mensagens e a grade (abertura, fechamento, intervalo, `BARBERSHOP_TIMEZONE`) ficam em `app/_constants/booking.ts`.
- `app/_lib/booking-schedule.ts` (sem imports de servidor, utilizável pela UI): `getBookingTimeList()`, `isWithinBookingSchedule(date)` e os helpers de fuso abaixo; `isWithinBookingSchedule` lê hora e minuto no fuso de Brasília via `Intl.DateTimeFormat` e exige segundos e milissegundos zerados.
- **Convenção de dia e hora:** o dia trafega como `yyyy-MM-dd` e o horário como `HH:mm`, ambos de Brasília (`BARBERSHOP_TIMEZONE`), nunca no fuso do navegador ou do servidor. Helpers em `app/_lib/booking-schedule.ts` (aceitam `Date | string` quando recebem um instante): `isValidBarbershopDay`, `barbershopDateTimeToDate(day, time)` (inverso, `Invalid Date` se a entrada for inválida), `getBarbershopDay`, `getBarbershopTime`, `getBarbershopDayRange(day)` (`{ start, end }`, intervalo `[start, end)`; lança em dia inválido), `getBarbershopNow()` (`{ day, time }`) e `barbershopDayToLocalDate(day)` (só para rotular no calendário/`format`). Instante inválido lança "Data inválida".
- **`getBookings({ serviceId, day })`** (`app/_actions/get-bookings.ts`): `day` é `yyyy-MM-dd` de Brasília, validado com `isValidBarbershopDay`; devolve `[]` sem sessão, lança "Dados inválidos" se a entrada for inválida e retorna `{ date }` das reservas do serviço em `[start, end)` do dia de Brasília. Substitui o antigo `date: Date`.
- `app/_lib/booking-errors.ts`: `isSlotTakenError` (`P2002` com `meta.target` contendo `serviceId` e `date` ou o nome `Booking_serviceId_date_key`) e `isServiceNotFoundError` (`P2003` com `meta.constraint` ou `meta.field_name` contendo `serviceId`). Fica fora do arquivo `"use server"`, que só exporta funções async. É o ponto único a trocar quando o índice mudar (ADR 0011).
- `ServiceItem` gera a lista com `getBookingTimeList()` e decide o comportamento só pelo `code`: o sheet só fecha no sucesso; em `SLOT_TAKEN`, `PAST_DATE` e `OUTSIDE_SCHEDULE` mantém o dia, limpa o horário e recarrega a lista do dia (RN-AG-05).

## Fluxo de cancelamento
`/bookings` (Server Component, dados de `app/_data/`) → `BookingItem` (cliente) → `deleteBooking`. Regras em [`business-rules/cancellation.md`](business-rules/cancellation.md).

## Camadas
- `app/_actions/`: server actions chamadas do cliente (escritas **e** leituras que o cliente precisa, como `getBookings`).
- `app/_data/`: leituras usadas por Server Components.
- `app/_components/`: UI de domínio; `app/_components/ui/` é o shadcn.
- `app/_lib/`: `auth` (`authOptions`), `auth-schemas` (schemas zod compartilhados, sem imports de servidor), `prisma` (`db`, com `omit` de `User.password`) e `utils` (`cn`), além de `booking-schedule` (grade e fuso, sem imports de servidor) e `booking-errors` (detecção de erros do Prisma na reserva, importa `@prisma/client`). `email` (`sendEmail`: provedor escolhido por `EMAIL_PROVIDER` (`outbox`, `resend` ou `smtp` com Nodemailer); `.mail-outbox/` sempre fora de produção, envio real em dev só com `resend`/`smtp` e nunca para `*.test`; [ADR 0015](decisions/0015-configurable-email-provider-resend-or-smtp.md)), `email-templates` (`verificationEmail` e `passwordResetEmail`, devolvem `{ subject, html, text }`) e `auth-tokens` (`createAuthToken`, `findValidAuthToken`, `consumeAuthToken`, `getAuthBaseUrl`, `buildAuthLink`; [ADR 0013](decisions/0013-auth-tokens-in-verification-token.md)). `auth-emails` (`sendVerificationEmail`, `sendPasswordResetEmail`) junta token, link, template e `sendEmail` e devolve `sent`, `rate_limited` ou `failed` sem lançar; é o único ponto que as actions usam para enviar e-mail de autenticação. `app/_constants/auth.ts` guarda códigos e mensagens de autenticação, os tipos, TTLs e limites dos tokens (`AUTH_TOKEN_TYPES`, `AUTH_TOKEN_TTL_MS`, `AUTH_TOKEN_RATE_LIMIT`) e `app/_constants/booking.ts`, a grade, o fuso, os códigos e as mensagens da reserva.
