export const normalizePhoneDigits = (value: string) => value.replace(/\D/g, "")

export const formatPhone = (digits: string) => {
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  }
  return digits
}

export const isValidPhone = (value: string) => {
  const digits = normalizePhoneDigits(value)
  return digits.length === 10 || digits.length === 11
}
