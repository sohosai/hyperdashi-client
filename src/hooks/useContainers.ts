import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  containerService,
  CreateContainerRequest,
  UpdateContainerRequest,
  BulkDeleteContainersRequest,
  BulkUpdateContainersDisposedStatusRequest,
} from '@/services'

export function useContainers(params?: {
  page?: number
  per_page?: number
  location?: string
  include_disposed?: boolean
  search?: string
  sort_by?: string
  sort_order?: 'asc' | 'desc'
}) {
  return useQuery({
    queryKey: ['containers', params],
    queryFn: async () => {
      const query = { page: 1, per_page: 1000, ...params }
      const result = await containerService.listContainers(query)
      if (params?.page || params?.per_page) return result
      // Selectors and the local advanced filters need every page, even for large inventories.
      const containers = [...result.containers]
      const pages = Math.ceil((result.total ?? 0) / (result.per_page || query.per_page))
      for (let page = 2; page <= pages; page++) {
        const next = await containerService.listContainers({ ...query, page })
        containers.push(...next.containers)
      }
      return { ...result, containers }
    },
  })
}

export function useContainer(id: string | null) {
  return useQuery({
    queryKey: ['containers', id],
    // Unwrap the { container } shape so consumers get Container directly
    queryFn: async () => {
      if (!id) return null
      const res = await containerService.getContainer(id)
      return res.container
    },
    enabled: !!id,
  })
}

export function useCreateContainer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateContainerRequest) => containerService.createContainer(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['containers'] })
    },
  })
}

export function useUpdateContainer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<UpdateContainerRequest> }) =>
      containerService.updateContainer(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['containers'] })
      queryClient.invalidateQueries({ queryKey: ['items'] })
    },
  })
}

export function useDeleteContainer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => containerService.deleteContainer(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['containers'] })
    },
  })
}

export function useBulkDeleteContainers() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: BulkDeleteContainersRequest) => containerService.bulkDeleteContainers(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['containers'] })
    },
  })
}

export function useBulkUpdateContainersDisposedStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: BulkUpdateContainersDisposedStatusRequest) =>
      containerService.bulkUpdateContainersDisposedStatus(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['containers'] })
    },
  })
}
