import { useWorkspace } from '@/components/layout/Layout'
import { ListHeading, StatusFilter } from '@/components/ui/ListControls'
import { MobileSort } from '@/components/ui/MobileSort'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { Selection } from '@heroui/react'
import {
  useItems, useCreateItem, useBulkUpdateItemsDisposedStatus, useBulkMoveToContainer,
  useContainers, useCableColors, useItemSuggestions,
} from '@/hooks'
import { itemsService } from '@/services'
import { BulkActionBar } from '@/components/ui/BulkActionBar'
import { parseItemList, writeItemList, type ItemListState, type ItemQuery } from '@/utils/itemParams'
import { savedColumns, visibleIds } from '@/utils/list'
import { ItemsFilterBar } from './components/ItemsFilterBar'
import { ItemsTable } from './components/ItemsTable'
import { ItemInlineCreator } from './components/ItemInlineCreator'
import { allColumnDefs, defaultVisibleColumnKeys, defaultColumnOrder } from './constants'

const columnOrderStorageKey = 'itemsListColumnOrder'
const columnVisibilityStorageKey = 'itemsListColumnVisibility'

export function ItemsList() {
  const { confirm } = useWorkspace()
  const [searchParams, setSearchParams] = useSearchParams()
  const state = parseItemList(searchParams)
  const { page, perPage, searchTerm, filters, sortDescriptor } = state
  const [isExportingCsv, setIsExportingCsv] = useState(false)
  const [actionError, setActionError] = useState('')
  const [selection, setSelection] = useState<Selection>(new Set())
  const [columnOrder, setColumnOrder] = useState(() =>
    savedColumns(columnOrderStorageKey, defaultColumnOrder))
  const [visibleColumnKeys, setVisibleColumnKeys] = useState(() =>
    savedColumns(columnVisibilityStorageKey, defaultVisibleColumnKeys, defaultColumnOrder))
  const orderedVisibleColumnKeys = columnOrder.filter(key => visibleColumnKeys.includes(key))
  const columns = [...orderedVisibleColumnKeys, 'actions'].flatMap(key =>
    allColumnDefs.filter(col => col.key === key))

  function changeList(changes: Partial<ItemListState>, replace = false) {
    setSearchParams(writeItemList({ ...state, page: 1, ...changes }), { replace })
  }

  const query: ItemQuery = {
    ...filters,
    search: searchTerm,
    sort_by: String(sortDescriptor.column),
    sort_order: sortDescriptor.direction === 'ascending' ? 'asc' : 'desc',
  }
  const { data, isLoading, error } = useItems({ ...query, page, per_page: perPage })
  const items = data?.data ?? []
  const { data: containersData } = useContainers()
  const containers = containersData?.containers ?? []
  const { data: cableColors } = useCableColors()
  const { data: locations = [] } = useItemSuggestions('storage_location')
  const uniqueValues = {
    storageLocations: [...new Set([...locations, ...containers.map(c => c.location)])].sort(),
    cableColors: [...new Set([
      ...(cableColors?.data ?? []).map(color => color.name),
      ...items.flatMap(item => item.cable_color_pattern ?? []),
      ...(filters.cable_color_pattern ? [filters.cable_color_pattern] : []),
    ])].sort(),
  }

  useEffect(() => {
    setSelection(new Set())
    setActionError('')
  }, [searchParams])

  useEffect(() => {
    if (data && page > Math.max(data.total_pages, 1)) {
      const params = new URLSearchParams(searchParams)
      params.set('page', String(Math.max(data.total_pages, 1)))
      setSearchParams(params, { replace: true })
    }
  }, [data, page, searchParams, setSearchParams])

  const create = useCreateItem()
  const dispose = useBulkUpdateItemsDisposedStatus()
  const move = useBulkMoveToContainer()
  const ids = visibleIds(items, selection)

  async function bulkAction(action: () => Promise<void>) {
    setActionError('')
    try {
      await action()
      setSelection(new Set())
    } catch {
      setActionError('一括操作に失敗しました。選択内容を確認し、もう一度お試しください。')
    }
  }

  async function handleExportCsv() {
    setActionError('')
    setIsExportingCsv(true)
    try {
      const { blob, filename } = await itemsService.exportCsv(query)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch {
      setActionError('CSVの出力に失敗しました。もう一度お試しください。')
    } finally {
      setIsExportingCsv(false)
    }
  }

  return (
    <div className="hd-list">
      <ListHeading title="備品管理" count={data?.total} to="/items/new" action="備品登録" />
      <StatusFilter<'available' | 'on_loan' | 'disposed'>
        options={{ available: '利用可能', on_loan: '貸出中', disposed: '廃棄済み' }}
        value={filters.status === 'all' ? undefined : filters.status}
        onChange={status => changeList({ filters: { ...filters, status } })}
      />
      <ItemsFilterBar
        searchTerm={searchTerm}
        setSearchTerm={term => changeList({ searchTerm: term }, true)}
        filters={{ ...filters, status: undefined }}
        onFiltersChange={next => changeList({ filters: { ...next, status: filters.status } }, true)}
        containers={containers}
        uniqueValues={uniqueValues}
        allColumnDefs={allColumnDefs}
        visibleColumnKeys={visibleColumnKeys}
        setVisibleColumnKeys={setVisibleColumnKeys}
        columnOrder={columnOrder}
        setColumnOrder={setColumnOrder}
        columnOrderStorageKey={columnOrderStorageKey}
        columnVisibilityStorageKey={columnVisibilityStorageKey}
        orderedVisibleColumnKeys={orderedVisibleColumnKeys}
        onExportCsv={handleExportCsv}
        isExportingCsv={isExportingCsv}
      />

      <div className="lg:hidden mb-4">
        <MobileSort columns={allColumnDefs} value={sortDescriptor} onChange={descriptor => changeList({ sortDescriptor: descriptor })} />
      </div>
      {actionError && <p role="alert" className="text-danger mb-3">{actionError}</p>}
      {error ? <p role="alert" className="text-danger">備品の読み込みに失敗しました。{error.message}</p> : (
        <ItemsTable
          items={items}
          columns={columns}
          isLoading={isLoading}
          sortDescriptor={sortDescriptor}
          onSortChange={descriptor => changeList({ sortDescriptor: descriptor })}
          selectionKeys={new Set(ids)}
          onSelectionChange={keys => setSelection(new Set(visibleIds(items, keys)))}
          containers={containers}
          total={data?.total || 0}
          page={page}
          perPage={perPage}
          setPage={next => changeList({ page: next })}
          setPerPage={next => changeList({ perPage: next })}
          totalPages={data?.total_pages || 0}
        />
      )}
      <div className="hd-inline">
        <ItemInlineCreator onSave={async item => {
          await create.mutateAsync({ ...item, storage_type: 'location' })
        }} />
      </div>
      {ids.length > 0 && <div aria-hidden="true" className="h-32 sm:h-12" />}
      <BulkActionBar
        selectedCount={ids.length}
        onSelectPage={ids.length < items.length
          ? () => setSelection(new Set(items.map(row => row.id))) : undefined}
        includesLoan={items.some(item => item.is_on_loan && ids.includes(item.id))}
        isPending={dispose.isPending || move.isPending}
        onClearSelection={() => setSelection(new Set())}
        onDispose={() => confirm({
          action: '一括廃棄', subject: `選択した備品 ${ids.length} 件`,
          onConfirm: () => bulkAction(() => dispose.mutateAsync({ ids, is_disposed: true })),
        })}
        onUndispose={() => bulkAction(() => dispose.mutateAsync({ ids, is_disposed: false }))}
        onMoveToContainer={containerId => bulkAction(() => move.mutateAsync({ ids, containerId }))}
        containers={containers}
      />
    </div>
  )
}
