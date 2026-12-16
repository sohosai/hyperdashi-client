import { Chip, Input, Select, SelectItem } from '@heroui/react'
import { FilterPopover } from './FilterPopover'

export interface ContainerFilterState {
  name?: string
  location?: string
  remarks?: string
  status?: 'active' | 'disposed' | 'all'
  item_count_from?: string
  item_count_to?: string
  created_at_from?: string
  created_at_to?: string
  updated_at_from?: string
  updated_at_to?: string
}

interface AdvancedContainerFiltersProps {
  filters: ContainerFilterState
  onFiltersChange: (filters: ContainerFilterState) => void
  uniqueValues: {
    locations: string[]
  }
}

export function AdvancedContainerFilters({
  filters,
  onFiltersChange,
  uniqueValues,
}: AdvancedContainerFiltersProps) {
  const updateFilter = (key: keyof ContainerFilterState, value: any) => {
    onFiltersChange({ ...filters, [key]: value })
  }

  const clearFilter = (key: keyof ContainerFilterState) => {
    const newFilters = { ...filters }
    delete newFilters[key]
    onFiltersChange(newFilters)
  }

  const activeFiltersCount = Object.keys(filters).filter(
    key => filters[key as keyof ContainerFilterState] != null && filters[key as keyof ContainerFilterState] !== ''
  ).length

  return (
    <div className="contents">
      <FilterPopover count={activeFiltersCount} onClear={() => onFiltersChange({})}>
        <Input
          label="名称"
          placeholder="名称で検索"
          size="sm"
          value={filters.name || ''}
          onValueChange={(value) => updateFilter('name', value)}
          isClearable
          onClear={() => clearFilter('name')}
        />

        <Select
          label="場所"
          placeholder="場所を選択"
          size="sm"
          selectedKeys={filters.location ? new Set([filters.location]) : new Set()}
          onSelectionChange={(keys) => {
            const value = Array.from(keys)[0] as string
            updateFilter('location', value === 'all' ? undefined : value)
          }}
        >
          <SelectItem key="all">すべて</SelectItem>
          {uniqueValues.locations.map((location) => (
            <SelectItem key={location}>{location}</SelectItem>
          )) as any}
        </Select>

        <Input
          label="備考"
          placeholder="備考で検索"
          size="sm"
          value={filters.remarks || ''}
          onValueChange={(value) => updateFilter('remarks', value)}
          isClearable
          onClear={() => clearFilter('remarks')}
        />


        <div className="flex gap-2">
          <Input
            label="備品数（最小）"
            placeholder="0"
            type="number"
            size="sm"
            value={filters.item_count_from || ''}
            onValueChange={(value) => updateFilter('item_count_from', value)}
            className="flex-1"
          />
          <Input
            label="備品数（最大）"
            placeholder="999"
            type="number"
            size="sm"
            value={filters.item_count_to || ''}
            onValueChange={(value) => updateFilter('item_count_to', value)}
            className="flex-1"
          />
        </div>

        <div className="flex gap-2">
          <Input
            label="作成日（開始）"
            placeholder="YYYY-MM-DD"
            type="date"
            size="sm"
            value={filters.created_at_from || ''}
            onValueChange={(value) => updateFilter('created_at_from', value)}
            className="flex-1"
          />
          <Input
            label="作成日（終了）"
            placeholder="YYYY-MM-DD"
            type="date"
            size="sm"
            value={filters.created_at_to || ''}
            onValueChange={(value) => updateFilter('created_at_to', value)}
            className="flex-1"
          />
        </div>

        <div className="flex gap-2">
          <Input
            label="更新日（開始）"
            placeholder="YYYY-MM-DD"
            type="date"
            size="sm"
            value={filters.updated_at_from || ''}
            onValueChange={(value) => updateFilter('updated_at_from', value)}
            className="flex-1"
          />
          <Input
            label="更新日（終了）"
            placeholder="YYYY-MM-DD"
            type="date"
            size="sm"
            value={filters.updated_at_to || ''}
            onValueChange={(value) => updateFilter('updated_at_to', value)}
            className="flex-1"
          />
        </div>
      </FilterPopover>

      {/* Active filters display */}
      {activeFiltersCount > 0 && (
        <div className="order-last flex flex-wrap basis-full min-w-0 gap-1">
          {Object.entries(filters).map(([key, value]) => {
            if (value == null || value === '') return null
            
            const getFilterLabel = (key: string, value: any) => {
              switch (key) {
                case 'status':
                  return `状態: ${value === 'active' ? '使用中' : '廃棄済み'}`
                case 'name': return `名称: ${value}`
                case 'location': return `場所: ${value}`
                case 'remarks': return `備考: ${value}`
                case 'created_at_from': return `登録日（開始）: ${value}`
                case 'created_at_to': return `登録日（終了）: ${value}`
                case 'updated_at_from': return `更新日（開始）: ${value}`
                case 'updated_at_to': return `更新日（終了）: ${value}`
                case 'item_count_from': return `備品数（最小）: ${value}`
                case 'item_count_to': return `備品数（最大）: ${value}`
                default:
                  return `${key}: ${value}`
              }
            }

            return (
              <Chip
                key={key}
                classNames={{ base: "max-w-full", content: "truncate" }}
                size="sm"
                variant="flat"
                onClose={() => clearFilter(key as keyof ContainerFilterState)}
              >
                {getFilterLabel(key, value)}
              </Chip>
            )
          })}
        </div>
      )}
    </div>
  )
}
