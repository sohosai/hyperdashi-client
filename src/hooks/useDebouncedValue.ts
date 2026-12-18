import { useEffect, useState } from 'react'

export function useDebouncedValue(value: string, delay = 200) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(value), delay)
    return () => window.clearTimeout(id)
  }, [value, delay])
  return settled
}
