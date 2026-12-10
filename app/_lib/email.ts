import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import nodemailer from "nodemailer"
import { Resend } from "resend"

import { AUTH_TOKEN_TYPES } from "../_constants/auth"

type EmailType =
  | (typeof AUTH_TOKEN_TYPES)[keyof typeof AUTH_TOKEN_TYPES]
  | "team-added"

interface SendEmailInput {
  to: string
  subject: string
  html: string
  text: string
  type: EmailType
  url: string
}

interface SendEmailResult {
  ok: boolean
}

const OUTBOX_DIR = ".mail-outbox"

const formatOutboxTimestamp = (date: Date) =>
  date.toISOString().replace(/[-:]/g, "").replace(".", "").replace("Z", "")

const sanitizeRecipient = (to: string) =>
  to.toLowerCase().replace(/[^a-z0-9@._-]/g, "_")

const writeToOutbox = async (input: SendEmailInput) => {
  const now = new Date()
  const dir = path.join(process.cwd(), OUTBOX_DIR)
  await mkdir(dir, { recursive: true })
  const fileName = `${formatOutboxTimestamp(now)}-${input.type}-${sanitizeRecipient(input.to)}.json`
  const filePath = path.join(dir, fileName)
  await writeFile(
    filePath,
    JSON.stringify(
      {
        to: input.to,
        subject: input.subject,
        type: input.type,
        url: input.url,
        text: input.text,
        html: input.html,
        createdAt: now.toISOString(),
      },
      null,
      2,
    ),
    "utf8",
  )
  return fileName
}

const EMAIL_PROVIDERS = ["outbox", "resend", "smtp"] as const

type EmailProvider = (typeof EMAIL_PROVIDERS)[number]

const isEmailProvider = (value: string): value is EmailProvider =>
  (EMAIL_PROVIDERS as readonly string[]).includes(value)

const resolveProvider = (isProduction: boolean): EmailProvider | null => {
  const raw = process.env.EMAIL_PROVIDER?.trim().toLowerCase()
  if (!raw) {
    if (!isProduction && process.env.EMAIL_DELIVERY?.trim()) {
      console.warn(
        "[email] EMAIL_DELIVERY foi substituída por EMAIL_PROVIDER; veja o README.",
      )
    }
    return isProduction ? "resend" : "outbox"
  }
  if (isEmailProvider(raw)) return raw
  console.error("[email] EMAIL_PROVIDER inválido; use outbox, resend ou smtp.")
  return null
}

const isTestRecipient = (to: string) => {
  const domain = to
    .slice(to.lastIndexOf("@") + 1)
    .trim()
    .toLowerCase()
  return domain === "test" || domain.endsWith(".test")
}

const describeError = (error: unknown) => {
  const name = error instanceof Error ? error.name : "erro desconhecido"
  const code = (error as { code?: unknown } | null)?.code
  return typeof code === "string" ? `${name}, ${code}` : name
}

const sendWithResend = async (input: SendEmailInput): Promise<boolean> => {
  try {
    const apiKey = process.env.RESEND_API_KEY
    const from = process.env.EMAIL_FROM
    if (!apiKey || !from) {
      console.error(
        "[email] Envio não realizado: RESEND_API_KEY ou EMAIL_FROM ausente.",
      )
      return false
    }

    const resend = new Resend(apiKey)
    const { error } = await resend.emails.send({
      from,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    })

    if (error) {
      console.error(`[email] Falha no envio (${error.name})`)
      return false
    }

    return true
  } catch (error) {
    const name = error instanceof Error ? error.name : "erro desconhecido"
    console.error(`[email] Falha no envio (${name})`)
    return false
  }
}

const sendWithSmtp = async (input: SendEmailInput): Promise<boolean> => {
  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com"
  const portRaw = process.env.SMTP_PORT?.trim() || "465"
  const port = /^\d+$/.test(portRaw) ? Number(portRaw) : NaN
  const user = process.env.SMTP_USER?.trim()
  const pass = process.env.SMTP_PASS

  if (!user || !pass || !Number.isInteger(port) || port < 1 || port > 65535) {
    console.error(
      "[email] Envio não realizado: configuração SMTP incompleta ou inválida.",
    )
    return false
  }

  const from = process.env.EMAIL_FROM?.trim() || {
    name: "FSC Barber",
    address: user,
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: port !== 465,
      auth: { user, pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
      logger: false,
      debug: false,
    })
    try {
      await transporter.sendMail({
        from,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
      })
      return true
    } finally {
      try {
        transporter.close()
      } catch {}
    }
  } catch (error) {
    console.error(`[email] Falha no envio SMTP (${describeError(error)})`)
    return false
  }
}

export const sendEmail = async (
  input: SendEmailInput,
): Promise<SendEmailResult> => {
  const isProduction = process.env.NODE_ENV === "production"
  let outboxOk = true

  if (!isProduction) {
    try {
      const fileName = await writeToOutbox(input)
      console.log(
        `[email] ${input.to} | ${input.subject} | ${OUTBOX_DIR}/${fileName}`,
      )
    } catch (error) {
      const name = error instanceof Error ? error.name : "erro desconhecido"
      console.error(`[email] Falha ao gravar no outbox (${name})`)
      outboxOk = false
    }
  }

  const failure = { ok: isProduction ? false : outboxOk }
  const provider = resolveProvider(isProduction)

  if (provider === null) return failure

  if (provider === "outbox") {
    if (!isProduction) return { ok: outboxOk }
    console.error(
      "[email] Envio não realizado: EMAIL_PROVIDER=outbox não é suportado em produção.",
    )
    return { ok: false }
  }

  if (!isProduction && isTestRecipient(input.to)) return { ok: outboxOk }

  const sent =
    provider === "resend"
      ? await sendWithResend(input)
      : await sendWithSmtp(input)

  return sent ? { ok: true } : failure
}
