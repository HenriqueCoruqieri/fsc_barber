import { createHash, randomBytes } from "node:crypto"
import type { Prisma } from "@prisma/client"

import {
  AUTH_TOKEN_RATE_LIMIT,
  AUTH_TOKEN_TYPES,
  AUTH_TOKEN_TTL_MS,
} from "../_constants/auth"
import { db } from "./prisma"

export type AuthTokenType =
  (typeof AUTH_TOKEN_TYPES)[keyof typeof AUTH_TOKEN_TYPES]

type Client = Prisma.TransactionClient | typeof db

const REVOKED_AT = new Date(0)

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex")

export const buildIdentifier = (type: AuthTokenType, email: string) =>
  `${type}:${email.trim().toLowerCase()}`

export const revokeAuthTokens = async (
  type: AuthTokenType,
  email: string,
  client: Client = db,
) => {
  await client.verificationToken.updateMany({
    where: {
      identifier: buildIdentifier(type, email),
      expires: { gt: new Date() },
    },
    data: { expires: REVOKED_AT },
  })
}

export const createAuthToken = async (
  type: AuthTokenType,
  email: string,
): Promise<{ token: string } | { rateLimited: true }> => {
  const identifier = buildIdentifier(type, email)
  const now = new Date()

  const windowStart = new Date(now.getTime() - AUTH_TOKEN_RATE_LIMIT.WINDOW_MS)
  const recentCount = await db.verificationToken.count({
    where: { identifier, createdAt: { gt: windowStart } },
  })
  if (recentCount >= AUTH_TOKEN_RATE_LIMIT.MAX_PER_WINDOW) {
    return { rateLimited: true }
  }

  const latest = await db.verificationToken.findFirst({
    where: { identifier },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  })
  if (
    latest &&
    latest.createdAt.getTime() >
      now.getTime() - AUTH_TOKEN_RATE_LIMIT.MIN_INTERVAL_MS
  ) {
    return { rateLimited: true }
  }

  await db.verificationToken.updateMany({
    where: { identifier, expires: { gt: now } },
    data: { expires: REVOKED_AT },
  })

  await db.verificationToken.deleteMany({
    where: { identifier, expires: { lt: now }, createdAt: { lt: windowStart } },
  })

  const token = randomBytes(32).toString("base64url")
  await db.verificationToken.create({
    data: {
      identifier,
      token: hashToken(token),
      expires: new Date(now.getTime() + AUTH_TOKEN_TTL_MS[type]),
    },
  })

  return { token }
}

export const findValidAuthToken = async (
  type: AuthTokenType,
  token: string,
): Promise<string | null> => {
  const record = await db.verificationToken.findFirst({
    where: {
      token: hashToken(token),
      identifier: { startsWith: `${type}:` },
      expires: { gt: new Date() },
    },
    select: { identifier: true },
  })
  return record ? record.identifier.slice(type.length + 1) : null
}

export const consumeAuthToken = async (
  type: AuthTokenType,
  token: string,
  client: Client = db,
): Promise<string | null> => {
  const hash = hashToken(token)
  const now = new Date()
  const prefix = `${type}:`

  const record = await client.verificationToken.findFirst({
    where: {
      token: hash,
      identifier: { startsWith: prefix },
      expires: { gt: now },
    },
    select: { identifier: true },
  })
  if (!record) return null

  const { count } = await client.verificationToken.updateMany({
    where: {
      token: hash,
      identifier: record.identifier,
      expires: { gt: now },
    },
    data: { expires: REVOKED_AT },
  })
  if (count !== 1) return null

  return record.identifier.slice(prefix.length)
}

export const getAuthBaseUrl = () => {
  const configured = process.env.NEXTAUTH_URL
  if (!configured && process.env.NODE_ENV === "production") {
    throw new Error("NEXTAUTH_URL ausente: não é possível montar o link.")
  }
  return (configured || "http://localhost:3000").replace(/\/+$/, "")
}

export const buildAuthLink = (path: string, token: string) =>
  `${getAuthBaseUrl()}${path}?token=${encodeURIComponent(token)}`
