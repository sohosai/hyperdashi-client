import { api } from './api'

export interface DuplicateItem {
  name: string
  item_type: string // "container" or "item"
}

export interface GlobalIdCheckResponse {
  exists: boolean
  found_in: string[] // "containers", "items"
  duplicates: DuplicateItem[]
}

export function duplicateLabelMessage(duplicates: DuplicateItem[]) {
  const names = duplicates.map(item =>
    `${item.item_type === 'container' ? 'コンテナ' : '備品'}「${item.name}」`
  )
  return `このIDは既に使用されています（${names.join('、')}）`
}

export const idCheckService = {
  async checkGlobalId(id: string): Promise<GlobalIdCheckResponse> {
    const response = await api.get<GlobalIdCheckResponse>(`/ids/check/${encodeURIComponent(id)}`)
    return response.data
  }
}