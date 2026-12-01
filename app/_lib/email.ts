import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { Resend } from "resend"

import { AUTH_TOKEN_TYPES } from "../_constants/auth"

type EmailType = (typeof AUTH_TOKEN_TYPES)[keyof typeof AUTH_TOKEN_TYPES]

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

export const sendEmail = async (
  input: SendEmailInput,
): Promise<SendEmailResult> => {
  const isProduction = process.env.NODE_ENV === "production"
  const useResend =
    isProduction ||
    process.env.EMAIL_DELIVERY?.trim().toLowerCase() === "resend"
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

  if (!useResend) return { ok: outboxOk }

  try {
    const apiKey = process.env.RESEND_API_KEY
    const from = process.env.EMAIL_FROM
    if (!apiKey || !from) {
      console.error(
        "[email] Envio não realizado: RESEND_API_KEY ou EMAIL_FROM ausente.",
      )
      return { ok: isProduction ? false : outboxOk }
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
      return { ok: isProduction ? false : outboxOk }
    }

    return { ok: true }
  } catch (error) {
    const name = error instanceof Error ? error.name : "erro desconhecido"
    console.error(`[email] Falha no envio (${name})`)
    return { ok: isProduction ? false : outboxOk }
  }
}
