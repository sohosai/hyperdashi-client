import { expect, test } from 'bun:test'
import { itemParams, parseItemList, writeItemList } from '../src/utils/itemParams'
import { visibleIds, inDateRange, collectPages } from '../src/utils/list'

test('URL keeps all filters, including zero and false, after changing pages', () => {
  const state = parseItemList(new URLSearchParams('page=2&name=x&label_id=y&purchase_year_from=2000&purchase_amount_to=0&storage_location=A&is_depreciation_target=false&qr_code_type=qr&sort_by=name&sort_order=asc'))
  expect(state.filters).toEqual({
    name: 'x', label_id: 'y', purchase_year_from: '2000', purchase_amount_to: '0',
    storage_location: 'A', is_depreciation_target: false, qr_code_type: 'qr',
  })
  expect(parseItemList(writeItemList(state))).toEqual(state)
  expect(itemParams({ ...state.filters, status: 'available' })).toMatchObject({
    is_on_loan: false, is_disposed: false, is_depreciation_target: false, purchase_amount_to: '0',
  })
})

test('bad links and cleared fields do not send invalid query parameters', () => {
  const state = parseItemList(new URLSearchParams('page=-2&per_page=0&sort_order=bad&status=all&qr_code_type=all&purchase_year_to=bad&name='))
  expect(state.page).toBe(1)
  expect(state.perPage).toBe(20)
  expect(state.filters).toEqual({})
  expect(itemParams({ status: 'on_loan', name: '', is_depreciation_target: null })).toEqual({is_on_loan: true})
})

test('bulk actions apply to the displayed records only', () => {
  const page = [{id:'a'},{id:'b'}]
  expect(visibleIds(page, 'all')).toEqual(['a','b'])
  expect(visibleIds(page, new Set(['b','c']))).toEqual(['b'])
})

test('date filters include both ends of the local calendar day', () => {
  const date = '2026-06-15'
  expect(inDateRange('2026-06-15T00:01', date, date)).toBe(true)
  expect(inDateRange('2026-06-15T23:59', date, date)).toBe(true)
  expect(inDateRange('2026-06-14T23:59', date, date)).toBe(false)
  expect(inDateRange('2026-06-16T00:00', date, date)).toBe(false)
})

test('selectors and duplicate checks include records after the first page', async () => {
  const getPage = async (page: number) => ({
    data: page === 1 ? ['a', 'b'] : ['c'],
    page, per_page: 2, total_pages: 2, total: 3,
  })
  expect((await collectPages(getPage)).data).toEqual(['a', 'b', 'c'])
})
