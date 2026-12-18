import { expect, test } from 'bun:test'
import { monthBounds, readLoanQuery } from '../src/utils/loanParams'

test('monthly loan links match the dashboard across a local year boundary', () => {
  const date = new Date(2026, 11, 15)
  const bounds = monthBounds(date)
  expect(new Date(bounds.loaned_from)).toEqual(new Date(2026, 11, 1))
  expect(new Date(bounds.loaned_before)).toEqual(new Date(2027, 0, 1))
  expect(readLoanQuery(new URLSearchParams('period=month&status=active&page=2'), date))
    .toMatchObject({ ...bounds, active_only: true, page: 2 })
})

test('loan URLs preserve returned-only search and reject unsupported sort and page values', () => {
  expect(readLoanQuery(new URLSearchParams('status=returned&search=desk&sort_by=oops&page=-1')))
    .toMatchObject({ active_only: false, search: 'desk', sort_by: 'loan_date', page: 1 })
  expect(readLoanQuery(new URLSearchParams('status=all')).active_only).toBeUndefined()
})
