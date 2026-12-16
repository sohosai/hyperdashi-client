import type { PaginatedResponse } from '@/types'
import type { Selection } from '@heroui/react'
import { format } from 'date-fns'

// HeroUI uses "all" for the rows of the current table, even with server pagination.
export function visibleIds(rows: { id: string }[], selection: Selection) {
  return rows.map(row => row.id).filter(id => selection === 'all' || selection.has(id))
}

export function inDateRange(value: string, from?: string, to?: string) {
  if (!from && !to) return true
  const day = format(new Date(value), 'yyyy-MM-dd')
  return (!from || day >= from) && (!to || day <= to)
}

export function savedColumns(key: string, defaults: string[], allowed = defaults): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null')
    if (Array.isArray(saved)) {
      const columns = saved.map(name => name === 'remarks' && allowed.includes('description') ? 'description' : name)
      return [...new Set<string>(columns.filter(name => allowed.includes(name)))]
    }
  } catch {
    // Ignore invalid preferences from older clients.
  }
  return defaults
}

// A selector or duplicate check cannot discard the second page of matches.
export async function collectPages<T>(getPage: (page: number) => Promise<PaginatedResponse<T>>) {
  const first = await getPage(1)
  const data = [...first.data]
  for (let page = 2; page <= first.total_pages; page++) {
    data.push(...(await getPage(page)).data)
  }
  return { ...first, data, per_page: data.length, total_pages: data.length ? 1 : 0 }
}
