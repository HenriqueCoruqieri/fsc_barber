import { useCallback, useRef } from "react"

interface UseDebouncedCallbackOptions {
  delay: number
}

const useDebouncedCallback = <TArgs extends unknown[]>(
  callback: (...args: TArgs) => void,
  { delay }: UseDebouncedCallbackOptions,
) => {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const callbackRef = useRef(callback)

  const cancel = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const schedule = (...args: TArgs) => {
    callbackRef.current = callback
    cancel()
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      callbackRef.current(...args)
    }, delay)
  }

  const cleanupRef = useCallback(() => cancel, [cancel])

  return { schedule, cancel, cleanupRef }
}

export default useDebouncedCallback
