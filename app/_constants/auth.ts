export const AUTH_ERROR_CODES = {
  GOOGLE_ACCOUNT: "GOOGLE_ACCOUNT",
  GOOGLE_CONFLICT: "google-conflict",
} as const

export const AUTH_MESSAGES = {
  INVALID_CREDENTIALS: "E-mail ou senha inválidos",
  GOOGLE_ACCOUNT: "Esta conta usa o login com Google. Entre com o Google.",
  EMAIL_LINKED_TO_GOOGLE:
    "Este e-mail já está vinculado a uma conta Google. Entre com o Google.",
  EMAIL_ALREADY_REGISTERED: "Este e-mail já está cadastrado.",
  GOOGLE_CONFLICT:
    "Este e-mail já tem cadastro com senha. Entre pela aba Entrar com seu e-mail e senha.",
  INVALID_DATA: "Dados inválidos",
  SIGN_UP_FAILED: "Não foi possível criar sua conta. Tente novamente.",
  SIGN_UP_SUCCESS_VERIFY:
    "Conta criada! Enviamos um link de confirmação para seu e-mail.",
  RESET_REQUESTED:
    "Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha.",
  ACTION_FAILED: "Não foi possível concluir. Tente novamente.",
  INVALID_TOKEN: "Link inválido ou expirado.",
  EMAIL_RATE_LIMITED: "Aguarde alguns instantes antes de pedir outro e-mail.",
  EMAIL_ALREADY_VERIFIED: "Seu e-mail já está confirmado.",
  VERIFICATION_SENT: "Enviamos um novo link para seu e-mail.",
  PASSWORD_RESET_DONE: "Senha redefinida. Faça login.",
  SETUP_PASSWORD_DONE: "Senha definida. Faça login.",
  EMAIL_NOT_VERIFIED: "Confirme seu e-mail para fazer reservas.",
} as const

export const AUTH_TOKEN_TYPES = {
  VERIFY: "verify",
  RESET: "reset",
  SETUP: "setup",
} as const

export const AUTH_TOKEN_TTL_MS = {
  verify: 24 * 60 * 60 * 1000,
  reset: 60 * 60 * 1000,
  setup: 5 * 24 * 60 * 60 * 1000,
} as const

export const AUTH_TOKEN_RATE_LIMIT = {
  MIN_INTERVAL_MS: 60 * 1000,
  WINDOW_MS: 60 * 60 * 1000,
  MAX_PER_WINDOW: 5,
} as const

export const PASSWORD_MAX_LENGTH_MESSAGE =
  "A senha deve ter no máximo 72 caracteres"

export const AUTH_TOKEN_PATHS: string[] = [
  "/verify-email",
  "/reset-password",
  "/set-password",
]
