import { findValidAuthToken, type AuthTokenType } from "../_lib/auth-tokens"
import { tokenSchema } from "../_lib/auth-schemas"

export const getAuthTokenStatus = async (
  type: AuthTokenType,
  token: unknown,
): Promise<"valid" | "invalid"> => {
  const parsed = tokenSchema.safeParse(token)
  if (!parsed.success) return "invalid"

  try {
    const email = await findValidAuthToken(type, parsed.data)
    return email ? "valid" : "invalid"
  } catch {
    return "invalid"
  }
}
