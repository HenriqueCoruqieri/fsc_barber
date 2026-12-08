import { redirect } from "next/navigation"
import { getPanelAccess } from "../_data/get-panel-access"
import { PANEL_HOME_PATH } from "../_constants/panel"

interface PostLoginPageProps {
  searchParams: Promise<{
    next?: string | string[]
  }>
}

const BASE_URL = "http://post-login.local"
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/

const sanitizeNext = (value?: string | string[]) => {
  const next = Array.isArray(value) ? value[0] : value
  if (
    !next ||
    CONTROL_CHARS.test(next) ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.includes("\\")
  ) {
    return "/"
  }
  try {
    const url = new URL(next, BASE_URL)
    if (url.origin !== BASE_URL) return "/"
    const path = `${url.pathname}${url.search}${url.hash}`
    if (path.startsWith("//") || path.includes("\\")) return "/"
    return path
  } catch {
    return "/"
  }
}

const PostLoginPage = async ({ searchParams }: PostLoginPageProps) => {
  const { next } = await searchParams
  const access = await getPanelAccess()
  if (access.status === "ok") redirect(PANEL_HOME_PATH)
  redirect(sanitizeNext(next))
}

export default PostLoginPage
