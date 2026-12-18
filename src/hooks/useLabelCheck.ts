import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { duplicateLabelMessage, idCheckService } from '@/services/idCheck'

// Tie the result to the current input, even if an older request finishes later.
export function useLabelCheck(input: string, original?: string) {
  const value = input?.trim() || ''
  const [debounced, setDebounced] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), 300)
    return () => clearTimeout(timer)
  }, [value])

  const needsCheck = !!value && value !== original
  const check = useQuery({
    queryKey: ['label-check', value],
    queryFn: () => idCheckService.checkGlobalId(value),
    enabled: needsCheck && value === debounced,
    retry: false,
  })
  const duplicate = needsCheck && !!check.data?.exists
  return {
    isCheckingDuplicate: needsCheck && (value !== debounced || check.isFetching),
    isDuplicateId: duplicate,
    duplicateMessage: duplicate && check.data ? duplicateLabelMessage(check.data.duplicates) : undefined,
  }
}
