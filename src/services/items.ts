import { api } from './api'
import type { Item, ItemPayload, PaginatedResponse } from '@/types'
import { itemParams, type ItemQuery } from '@/utils/itemParams'

function parseFilenameFromContentDisposition(contentDisposition?: string): string | undefined {
  if (!contentDisposition) return undefined

  // Prefer RFC 5987 form: filename*=UTF-8''...
  const filenameStarMatch = contentDisposition.match(/filename\*=(?:UTF-8''|utf-8'')?([^;]+)/i)
  if (filenameStarMatch?.[1]) {
    const raw = filenameStarMatch[1].trim().replace(/^\"|\"$/g, '')
    try {
      return decodeURIComponent(raw)
    } catch {
      return raw
    }
  }

  const filenameMatch = contentDisposition.match(/filename=([^;]+)/i)
  if (filenameMatch?.[1]) {
    return filenameMatch[1].trim().replace(/^\"|\"$/g, '')
  }

  return undefined
}

export const itemsService = {
  async getAll(params?: ItemQuery): Promise<PaginatedResponse<Item>> {
    const { data } = await api.get('/items', { params: itemParams(params) })
    return {
      data: data.items,
      total: data.total,
      page: data.page,
      per_page: data.per_page,
      total_pages: Math.ceil(data.total / data.per_page),
    }
  },

  async exportCsv(params?: ItemQuery): Promise<{ blob: Blob; filename: string }> {
    const response = await api.get<Blob>('/items/csv', {
      params: itemParams(params),
      responseType: 'blob',
    })

    const filename =
      parseFilenameFromContentDisposition(response.headers['content-disposition']) || 'items.csv'

    return { blob: response.data, filename }
  },

  async getById(id: string): Promise<Item> {
    const response = await api.get(`/items/${id}`)
    return response.data
  },

  async create(data: ItemPayload): Promise<Item> {
    const response = await api.post('/items', data)
    return response.data
  },

  async update(id: string, data: Partial<ItemPayload>): Promise<Item> {
    const response = await api.put(`/items/${id}`, data)
    return response.data
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/items/${id}`)
  },

  async uploadImage(id: string, file: File): Promise<{ image_url: string }> {
    const formData = new FormData()
    formData.append('image', file)

    const response = await api.post(`/items/${id}/image`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data
  },

  async dispose(id: string): Promise<Item> {
    const response = await api.post(`/items/${id}/dispose`)
    return response.data
  },

  async undispose(id: string): Promise<Item> {
    const response = await api.post(`/items/${id}/undispose`)
    return response.data
  },

  async getByLabelId(labelId: string): Promise<Item> {
    const response = await api.get(`/items/by-label/${encodeURIComponent(labelId)}`)
    return response.data
  },

  async checkLabelId(labelId: string): Promise<{ exists: boolean }> {
    const response = await api.get<{ exists: boolean }>(`/items/check/${labelId}`)
    return response.data
  },

  async getSuggestions(field: 'name' | 'connection_names' | 'cable_color_pattern' | 'storage_location'): Promise<string[]> {
    try {
      // Try to get suggestions from a dedicated endpoint if available
      // Note: backend uses plural for storage_locations endpoint
      const endpoint = field === 'storage_location' ? 'storage_locations' : field === 'name' ? 'names' : field
      const response = await api.get(`/items/suggestions/${endpoint}`)
      return response.data.suggestions || []
    } catch (error) {
      // If endpoint doesn't exist, extract from all items
      const allItems = await this.getAll({ per_page: 1000 })
      const suggestions = new Set<string>()

      allItems.data.forEach(item => {
        const fieldValue = item[field]
        if ((field === 'storage_location' || field === 'name') && typeof fieldValue === 'string' && fieldValue) {
          // name and storage_location are single strings
          suggestions.add(fieldValue.trim())
        } else if (Array.isArray(fieldValue)) {
          // connection_names and cable_color_pattern are arrays
          fieldValue.forEach(value => {
            if (value && typeof value === 'string') {
              suggestions.add(value.trim())
            }
          })
        }
      })

      return Array.from(suggestions).sort()
    }
  },

  bulkDelete: async (ids: string[]): Promise<void> => {
    await api.delete('/items/bulk', { data: { ids } });
  },

  bulkUpdateDisposedStatus: async (
    ids: string[],
    is_disposed: boolean
  ): Promise<void> => {
    await api.put('/items/bulk/disposed', { ids, is_disposed });
  },

  bulkMoveToContainer: async (
    ids: string[],
    containerId: string
  ): Promise<void> => {
    await api.put('/items/bulk/container', {
      ids,
      container_id: containerId,
      storage_type: 'container'
    });
  },

  bulkUpdateStorageLocation: async (
    ids: string[],
    storageLocation: string
  ): Promise<void> => {
    await api.put('/items/bulk/location', {
      ids,
      storage_location: storageLocation,
      storage_type: 'location'
    });
  },
};
