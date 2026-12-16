import type { LoanQuery } from '@/services/loans'

export function monthBounds(date: Date) {
  return {
    loaned_from: new Date(date.getFullYear(), date.getMonth(), 1).toISOString(),
    loaned_before: new Date(date.getFullYear(), date.getMonth() + 1, 1).toISOString(),
  }
}

const sortable = ['loan_date', 'student_name', 'item_name', 'organization', 'return_date']

export function readLoanQuery(params: URLSearchParams, now = new Date()): LoanQuery {
  const page = Number(params.get('page'))
  const status = params.get('status')
  const column = params.get('sort_by') ?? ''
  return {
    page: Number.isInteger(page) && page > 0 && page <= 0xffffffff ? page : 1,
    per_page: 20,
    search: params.get('search') || undefined,
    active_only: status === 'active' ? true : status === 'returned' ? false : undefined,
    sort_by: sortable.includes(column) ? column : 'loan_date',
    sort_order: params.get('sort_order') === 'asc' ? 'asc' : 'desc',
    ...(params.get('period') === 'month' && monthBounds(now)),
  }
}
