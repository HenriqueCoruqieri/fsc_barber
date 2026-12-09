import { ALLOWED_IMAGE_HOSTS } from "../_constants/images"

export const isAllowedImageUrl = (url: string) => {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }
  return (
    parsed.protocol === "https:" &&
    ALLOWED_IMAGE_HOSTS.includes(parsed.hostname)
  )
}
