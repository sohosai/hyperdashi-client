import { InlineCreateRow } from '@/components/ui/InlineCreateRow'
import { ListHeading, StatusFilter } from '@/components/ui/ListControls'
import { useWorkspace } from '@/components/layout/Layout'
import { InventoryImage } from '@/components/ui/InventoryImage'
import { MobileSort } from '@/components/ui/MobileSort'
import { useState, useEffect } from 'react'
import { AdvancedContainerFilters, ContainerFilterState } from '@/components/ui/AdvancedContainerFilters'
import { visibleIds, savedColumns, inDateRange } from '@/utils/list'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Button,
  Input,
  Chip,
  Checkbox,
  Popover,
  PopoverTrigger,
  PopoverContent,
  SortDescriptor,
  Selection,
} from '@heroui/react'
import { Search, Package, Edit, Eye, Trash2, RotateCcw, GripVertical, Settings } from 'lucide-react'
import {
  useContainers,
  useUpdateContainer,
  useCreateContainer,
  useBulkUpdateContainersDisposedStatus,
} from '@/hooks'
import { ContainerWithItemCount } from '@/services'
import { EnhancedList, ColumnDef } from '@/components/ui/EnhancedList'
import { EditableCell } from '@/components/ui/EditableCell'
import { ContainerBulkActionBar } from '@/components/ui/ContainerBulkActionBar'
import { SingleLocationInput } from '@/components/ui/SingleLocationInput'

// dnd-kit imports
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

export function ContainersList() {
  // Move sensors hook to top-level to avoid conditional hook call
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );
  const { confirm } = useWorkspace()
  const [params, setParams] = useSearchParams()
  const origin = { list: '/containers?' + params }
  const searchQuery = params.get('search') ?? ''
  const sortDescriptor: SortDescriptor = {
    column: params.get('sort_by') || 'created_at',
    direction: params.get('sort_order') === 'asc' ? 'ascending' : 'descending',
  }
  const [selectedKeys, setSelectedKeys] = useState<Selection>(new Set())
  const filters: ContainerFilterState = {}
  const fields = ['name', 'location', 'remarks', 'item_count_from', 'item_count_to',
    'created_at_from', 'created_at_to', 'updated_at_from', 'updated_at_to'] as const
  for (const key of fields) {
    const value = params.get(key)
    if (value) filters[key] = value
  }
  const status = params.get('status')
  if (status === 'active' || status === 'disposed') filters.status = status
  const update = (values: Record<string, string | undefined>, replace = true) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace })
  }
  const setSearchQuery = (search: string) => update({ search })
  const setSortDescriptor = (sort: SortDescriptor) => update({
    sort_by: String(sort.column), sort_order: sort.direction === 'ascending' ? 'asc' : 'desc',
  }, false)

  // Column selection state
  // All possible columns for Container
  const allColumnDefs: ColumnDef<ContainerWithItemCount>[] = [
    { key: 'name', label: '名称', sortable: true },
    { key: 'location', label: '場所', sortable: true },
    { key: 'description', label: '備考' },
    { key: 'image_url', label: '画像' },
    { key: 'item_count', label: '備品数', sortable: true },
    { key: 'is_disposed', label: '状態', sortable: true },
    { key: 'created_at', label: '登録日', sortable: true },
    { key: 'updated_at', label: '更新日', sortable: true },
    { key: 'actions', label: '操作', align: 'end' },
  ]
  const columnStorageKey = 'containersListColumns'
  const defaultColumnKeys = allColumnDefs.map(col => col.key).filter(key => key !== 'actions')
  const [visibleColumnKeys, setVisibleColumnKeys] = useState(() =>
    savedColumns(columnStorageKey, defaultColumnKeys))

  const handleToggleColumn = (key: string) => {
    let next: string[]
    if (visibleColumnKeys.includes(key)) {
      next = visibleColumnKeys.filter(k => k !== key)
    } else {
      next = [...visibleColumnKeys, key]
    }
    setVisibleColumnKeys(next)
    localStorage.setItem(columnStorageKey, JSON.stringify(next))
  }

  const columns = [...visibleColumnKeys, 'actions'].flatMap(key =>
    allColumnDefs.filter(col => col.key === key))

  const { data: containersData, isLoading, error } = useContainers({
    include_disposed: true,
    sort_by: sortDescriptor.column as string,
    sort_order: sortDescriptor.direction === 'ascending' ? 'asc' : 'desc',
  })
  const allContainers = containersData?.containers ?? []

  // Apply client-side filters
  const term = searchQuery.trim().toLowerCase()
  const containers = allContainers.filter(c => {
    if (term && ![c.id, c.name, c.location, c.description].some(v => v?.toLowerCase().includes(term))) return false
    if (filters.location && c.location !== filters.location) return false
    // Name filter
    if (filters.name && !c.name.toLowerCase().includes(filters.name.toLowerCase())) return false

    // Remarks filter  
    if (filters.remarks && !c.description?.toLowerCase().includes(filters.remarks.toLowerCase())) return false

    // Status filter
    if (filters.status === 'active' && c.is_disposed) return false
    if (filters.status === 'disposed' && !c.is_disposed) return false

    // Item count filter
    const minItemCount = filters.item_count_from ? parseInt(filters.item_count_from, 10) : undefined
    const maxItemCount = filters.item_count_to ? parseInt(filters.item_count_to, 10) : undefined
    if (minItemCount !== undefined && c.item_count < minItemCount) return false
    if (maxItemCount !== undefined && c.item_count > maxItemCount) return false

    return inDateRange(c.created_at, filters.created_at_from, filters.created_at_to)
      && inDateRange(c.updated_at, filters.updated_at_from, filters.updated_at_to)
  })

  const uniqueValues = { locations: [...new Set(allContainers.map(c => c.location).filter(Boolean))].sort() }
  const updateContainerMutation = useUpdateContainer()
  const createContainerMutation = useCreateContainer()
  const bulkUpdate = useBulkUpdateContainersDisposedStatus()
  const ids = visibleIds(containers, selectedKeys)
  useEffect(() => {
    setSelectedKeys(new Set())
  }, [params])

  const handleUpdateContainer = (id: string, data: Partial<ContainerWithItemCount>) => {
    updateContainerMutation.mutate({ id, data })
  }

  const handleBulkUpdate = (is_disposed: boolean) => {
    bulkUpdate.mutate({ ids, is_disposed }, { onSuccess: () => setSelectedKeys(new Set()) })
  }

  const renderCell = (container: ContainerWithItemCount, columnKey: React.Key) => {
    const cellValue = container[columnKey as keyof ContainerWithItemCount]

    switch (columnKey) {
      case 'name':
        return (
          <EditableCell
            value={container.name}
            onSave={(newValue) => handleUpdateContainer(container.id, { name: newValue })}
          >
            <div className="flex items-center gap-2">
              <Package size={16} className="text-default-500" />
              {container.name}
            </div>
          </EditableCell>
        )
      case 'location':
        return (
          <EditableCell
            value={container.location}
            onSave={(newValue) => handleUpdateContainer(container.id, { location: newValue })}
            suggestions={uniqueValues.locations}
          >
            <Chip size="sm" variant="flat" color="default">
              {container.location}
            </Chip>
          </EditableCell>
        )
      case 'item_count':
        return (
          <Chip size="sm" variant={container.item_count > 0 ? 'flat' : 'bordered'}>
            {container.item_count} 個
          </Chip>
        )
      case 'is_disposed':
        return (
          <span className={container.is_disposed ? 'hd-badge' : 'hd-badge hd-available'}>
            {container.is_disposed ? '廃棄済み' : '使用中'}
          </span>
        )
      case 'description':
        return (
          <EditableCell
            value={container.description || ''}
            onSave={(newValue) => handleUpdateContainer(container.id, { description: newValue })}
          >
            <span className="text-sm">{container.description || '-'}</span>
          </EditableCell>
        )
      case 'image_url':
        if (!container.image_url) return '-'
        return (
          <div className="flex items-center">
            <InventoryImage expandable thumbnail
              src={container.image_url}
              alt={container.name}
              className="w-10 h-10 object-cover rounded border cursor-pointer hover:opacity-80 transition-opacity"
            />
          </div>
        )
      case 'created_at':
        if (!container.created_at) return '-'
        const createdDate = new Date(container.created_at)
        const cYyyy = createdDate.getFullYear()
        const cMm = String(createdDate.getMonth() + 1).padStart(2, '0')
        const cDd = String(createdDate.getDate()).padStart(2, '0')
        return `${cYyyy}/${cMm}/${cDd}`
      case 'updated_at':
        if (!container.updated_at) return '-'
        const updatedDate = new Date(container.updated_at)
        const uYyyy = updatedDate.getFullYear()
        const uMm = String(updatedDate.getMonth() + 1).padStart(2, '0')
        const uDd = String(updatedDate.getDate()).padStart(2, '0')
        return `${uYyyy}/${uMm}/${uDd}`
      case 'actions':
        return (
          <div className="hd-row-actions">
            <Button as={Link} state={origin} to={`/containers/${encodeURIComponent(container.id)}`} isIconOnly size="sm" variant="light" title="詳細">
              <Eye size={16} />
            </Button>
            <Button as={Link} state={origin} to={`/containers/${encodeURIComponent(container.id)}/edit`} isIconOnly size="sm" variant="light" title="編集">
              <Edit size={16} />
            </Button>
            {container.is_disposed ? (
              <Button
                isIconOnly
                size="sm"
                variant="light"
                color="success"
                title="復元"
                onPress={() => handleUpdateContainer(container.id, { is_disposed: false })}
              >
                <RotateCcw size={16} />
              </Button>
            ) : (
              <Button
                isIconOnly
                size="sm"
                variant="light"
                color="danger"
                title="廃棄"
                onPress={() => confirm({
                  action: '廃棄', subject: `「${container.name}」（${container.id}）`,
                  onConfirm: () => handleUpdateContainer(container.id, { is_disposed: true }),
                })}
              >
                <Trash2 size={16} />
              </Button>
            )}
          </div>
        )
      default:
        return <div>{cellValue as any}</div>
    }
  }

  const renderCard = (container: ContainerWithItemCount) => (
    <div className="flex flex-col gap-2">
      <Link className="font-semibold text-base" state={origin} to={`/containers/${encodeURIComponent(container.id)}`}>{container.name}</Link>
      <div className="text-sm text-default-500">{container.location}</div>
      <div className="flex gap-2">{renderCell(container, 'is_disposed')}{renderCell(container, 'item_count')}</div>
      {container.description && <p className="text-sm">{container.description}</p>}
      <div className="flex justify-end">
        {renderCell(container, 'actions')}
      </div>
    </div>
  )


  if (error) return <div>コンテナの読み込み中にエラーが発生しました。</div>

  return (
    <div className="hd-list">
      <ListHeading title="コンテナ管理" count={isLoading ? undefined : containers.length}
        action="コンテナ作成" to="/containers/new" />
      <StatusFilter<'active' | 'disposed'> options={{ active: '使用中', disposed: '廃棄済み' }}
        value={status === 'active' || status === 'disposed' ? status : undefined}
        onChange={status => update({ status }, false)} />
      {(bulkUpdate.error || updateContainerMutation.error) && (
        <p role="alert" className="text-danger mb-3">コンテナを更新できませんでした。入力内容を確認してください。</p>
      )}

      <div className="hd-tools">
        <Input
          isClearable
          className="min-w-0"
          aria-label="コンテナ検索"
          placeholder="ID・名称・場所・備考で検索..."
          startContent={<Search size={17} />}
          value={searchQuery}
          onClear={() => setSearchQuery('')}
          onValueChange={setSearchQuery}
        />
        <div className="contents">
          <AdvancedContainerFilters
            filters={{ ...filters, status: undefined }}
            onFiltersChange={next => update(Object.fromEntries(fields.map(key => [key, next[key]])))}
            uniqueValues={uniqueValues}
          />
          <Popover placement="bottom-end" shouldCloseOnScroll={false}>
            <PopoverTrigger>
              <Button
                size="sm"
                variant="bordered"
                className="hidden lg:inline-flex"
                aria-label="表示列"
                startContent={<Settings size={16} />}
              >
                表示列
              </Button>
            </PopoverTrigger>
            <PopoverContent className="p-0">
              <div className="p-4 w-80 max-w-[94vw] bg-content1 text-foreground">
                <h2 className="text-lg font-bold mb-2">表示列</h2>
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={({ active, over }) => {
                    if (over && active.id !== over.id) {
                      const oldIndex = visibleColumnKeys.indexOf(active.id as string)
                      const newIndex = visibleColumnKeys.indexOf(over?.id as string)
                      const newOrder = arrayMove(visibleColumnKeys, oldIndex, newIndex)
                      setVisibleColumnKeys(newOrder)
                      localStorage.setItem(columnStorageKey, JSON.stringify(newOrder))
                    }
                  }}
                >
                  <SortableContext
                    items={visibleColumnKeys}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-1">
                      {visibleColumnKeys.map(key => {
                        const col = allColumnDefs.find(c => c.key === key)
                        if (!col) return null
                        return (
                          <SortableColumnItem
                            key={col.key}
                            id={col.key}
                            label={col.label}
                            checked={true}
                            onToggle={() => handleToggleColumn(col.key as string)}
                            useHeroUI
                          />
                        )
                      })}
                      {allColumnDefs
                        .filter(col => col.key !== 'actions' && !visibleColumnKeys.includes(col.key))
                        .map(col => (
                          <div key={col.key} className="flex items-center gap-2 px-2 py-1 opacity-60">
                            <input
                              type="checkbox"
                              checked={false}
                              onChange={() => handleToggleColumn(col.key as string)}
                              tabIndex={-1}
                              className="accent-blue-500"
                              style={{ pointerEvents: 'auto' }}
                            />
                            <span>{col.label}</span>
                          </div>
                        ))}
                    </div>
                  </SortableContext>
                </DndContext>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <div className="lg:hidden mb-4">
        <MobileSort columns={allColumnDefs} value={sortDescriptor} onChange={setSortDescriptor} />
      </div>
      <div className="hd-table-panel">
        <EnhancedList<ContainerWithItemCount>
          items={containers}
          columns={columns}
          isLoading={isLoading}
          sortDescriptor={sortDescriptor}
          onSortChange={setSortDescriptor}
          renderCell={renderCell}
          renderCard={renderCard}
          emptyContent="コンテナが見つかりません"
          selectionMode="multiple"
          selectedKeys={new Set(ids)}
          onSelectionChange={keys => setSelectedKeys(new Set(visibleIds(containers, keys)))}
        />
      </div>

      <div className="hd-inline">
        <ContainerInlineCreatorRow
          locationSuggestions={uniqueValues.locations}
          onSave={async ({ id, name, location }) => {
            await createContainerMutation.mutateAsync({ ...(id && { id }), name, location })
          }}
        />
      </div>

      {ids.length > 0 && <div aria-hidden="true" className="h-24" />}
      <ContainerBulkActionBar
        selectedCount={ids.length}
        onSelectPage={ids.length < containers.length
          ? () => setSelectedKeys(new Set(containers.map(row => row.id))) : undefined}
        isPending={bulkUpdate.isPending}
        onClearSelection={() => setSelectedKeys(new Set([]))}
        onDispose={() => confirm({
          action: '一括廃棄', subject: `選択したコンテナ ${ids.length} 件`, onConfirm: () => handleBulkUpdate(true),
        })}
        onUndispose={() => handleBulkUpdate(false)}
      />
    </div>
  )
}

// Custom inline creator row for containers
function ContainerInlineCreatorRow({
  locationSuggestions,
  onSave,
}: {
  locationSuggestions: string[],
  onSave: (value: { id: string; name: string; location: string }) => Promise<void>
}) {
  const [id, setId] = useState('')
  const [name, setName] = useState('')
  const [location, setLocation] = useState('')

  return (
    <InlineCreateRow
      title="コンテナを簡単に追加"
      labelId={id}
      canSave={!!name.trim() && !!location.trim()}
      onSave={async () => {
        await onSave({ id: id.trim(), name: name.trim(), location: location.trim() })
        setId('')
        setName('')
        setLocation('')
      }}
    >
      {isSaving => (
        <>
          <Input autoFocus isRequired label="コンテナ名" aria-label="コンテナ名" size="sm"
            value={name} onValueChange={setName} isDisabled={isSaving} />
          <Input label="ラベルID（空欄で自動発行）" aria-label="コンテナID" size="sm"
            value={id} onValueChange={setId} isDisabled={isSaving} />
          <SingleLocationInput
            label="場所"
            placeholder="場所を入力または選択"
            value={location}
            onChange={setLocation}
            suggestions={locationSuggestions}
            size="sm"
            isRequired
            isDisabled={isSaving}
          />
        </>
      )}
    </InlineCreateRow>
  )
}

// Sortable column item for drag-and-drop
function SortableColumnItem({ id, label, checked, onToggle, useHeroUI }: { id: string, label: string, checked: boolean, onToggle: () => void, useHeroUI?: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    cursor: 'grab',
    background: isDragging ? '#f0f0f0' : undefined,
    borderRadius: 4,
    padding: '2px 0'
  }
  if (useHeroUI) {
    return (
      <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="flex items-center gap-2 px-2 py-1">
        <GripVertical size={16} className="text-default-500" />
        <Checkbox
          isSelected={checked}
          onValueChange={onToggle}
          size="sm"
          color="primary"
          className="pointer-events-auto"
        >
          {label}
        </Checkbox>
      </div>
    )
  }
  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="flex items-center gap-2 px-2 py-1">
      <GripVertical size={16} className="text-default-500" />
      <input
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        tabIndex={-1}
        className="accent-blue-500"
        style={{ pointerEvents: 'auto' }}
      />
      <span>{label}</span>
    </div>
  )
}
