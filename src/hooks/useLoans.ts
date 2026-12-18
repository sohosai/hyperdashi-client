import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { loansService, type LoanQuery } from '@/services'

export function useLoans(params?: LoanQuery) {
  return useQuery({
    queryKey: ['loans', params],
    queryFn: () => loansService.getAll(params),
  })
}

export function useLoan(id: number) {
  return useQuery({
    queryKey: ['loans', id],
    queryFn: () => loansService.getById(id),
    enabled: !!id,
  })
}

export function useCreateLoan() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: loansService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loans'] })
      queryClient.invalidateQueries({ queryKey: ['items'] })
    },
  })
}

export function useReturnItem() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: async (target: { id: number } | { itemId: string }) => {
      const loan = 'id' in target ? target : await loansService.getActiveByItemId(target.itemId)
      if (!loan) throw new Error('貸出中の記録が見つかりません。')
      return loansService.returnItem(loan.id, {})
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loans'] })
      queryClient.invalidateQueries({ queryKey: ['items'] })
    },
  })
}

export function useActiveLoan(itemId: string) {
  return useQuery({
    queryKey: ['loans', 'active', itemId],
    queryFn: () => loansService.getActiveByItemId(itemId),
    enabled: !!itemId,
  })
}

export function useLoanHistory(params?: {
  page?: number
  per_page?: number
  item_id?: string
  student_number?: string
}) {
  return useQuery({
    queryKey: ['loans', 'history', params],
    queryFn: () => loansService.getHistory(params),
  })
}