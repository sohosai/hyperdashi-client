import type { SortDescriptor } from '@heroui/react'

export interface FilterState {
  name?: string
  label_id?: string
  model_number?: string
  storage_location?: string
  container_id?: string
  status?: 'available' | 'on_loan' | 'disposed' | 'all'
  purchase_year_from?: string
  purchase_year_to?: string
  purchase_amount_from?: string
  purchase_amount_to?: string
  storage_type?: 'location' | 'container' | 'all'
  is_depreciation_target?: boolean | null
  connection_names?: string
  cable_color_pattern?: string
  qr_code_type?: 'qr' | 'barcode' | 'none' | 'all'
}

export type ItemQuery = FilterState & {
  page?: number
  per_page?: number
  search?: string
  sort_by?: string
  sort_order?: 'asc' | 'desc'
}

export interface ItemListState {
  page: number
  perPage: number
  searchTerm: string
  filters: FilterState
  sortDescriptor: SortDescriptor
}

const textFields = ['name', 'label_id', 'model_number', 'storage_location', 'container_id',
  'connection_names', 'cable_color_pattern'] as const
const numericFields = ['purchase_year_from', 'purchase_year_to', 'purchase_amount_from', 'purchase_amount_to'] as const

export function parseItemList(params: URLSearchParams): ItemListState {
  const page = Number(params.get('page'))
  const perPage = Number(params.get('per_page'))
  const filters: FilterState = {}
  for (const field of textFields) {
    const value = params.get(field)
    if (value) filters[field] = value
  }
  for (const field of numericFields) {
    const value = params.get(field)
    if (value && Number.isFinite(Number(value)) && (!field.startsWith('purchase_year') || /^\d{1,4}$/.test(value))) {
      filters[field] = value
    }
  }
  const depreciation = params.get('is_depreciation_target')
  if (depreciation === 'true' || depreciation === 'false') filters.is_depreciation_target = depreciation === 'true'
  const status = params.get('status')
  if (status === 'available' || status === 'disposed' || status === 'on_loan') filters.status = status
  const storage = params.get('storage_type')
  if (storage === 'location' || storage === 'container') filters.storage_type = storage
  const code = params.get('qr_code_type')
  if (code === 'qr' || code === 'barcode' || code === 'none') filters.qr_code_type = code

  return {
    page: Number.isSafeInteger(page) && page > 0 && page <= 0xffffffff ? page : 1,
    perPage: [10, 20, 50, 100].includes(perPage) ? perPage : 20,
    searchTerm: params.get('search') || '',
    sortDescriptor: {
      column: params.get('sort_by') || 'created_at',
      direction: params.get('sort_order') === 'asc' ? 'ascending' : 'descending',
    },
    filters,
  }
}

function activeFields(fields: ItemQuery) {
  return Object.fromEntries(Object.entries(fields).filter(([key, value]) =>
    value != null && value !== '' && !(value === 'all' && ['status', 'storage_type', 'qr_code_type'].includes(key))
  ))
}

export function writeItemList({ page, perPage, searchTerm, sortDescriptor, filters }: ItemListState) {
  const params = new URLSearchParams()
  if (page > 1) params.set('page', String(page))
  if (perPage !== 20) params.set('per_page', String(perPage))
  if (searchTerm) params.set('search', searchTerm)
  if (sortDescriptor.column !== 'created_at') params.set('sort_by', String(sortDescriptor.column))
  if (sortDescriptor.direction === 'ascending') params.set('sort_order', 'asc')
  for (const [key, value] of Object.entries(activeFields(filters))) params.set(key, String(value))
  return params
}

export function itemParams({ status, ...params }: ItemQuery = {}) {
  return {
    ...activeFields(params),
    ...(status === 'available' && { is_on_loan: false, is_disposed: false }),
    ...(status === 'on_loan' && { is_on_loan: true }),
    ...(status === 'disposed' && { is_disposed: true }),
  }
}
