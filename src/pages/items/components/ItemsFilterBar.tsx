import { Input, Button, Popover, PopoverTrigger, PopoverContent } from '@heroui/react'
import { Download, Search, Settings } from 'lucide-react'
import type { FilterState } from '@/utils/itemParams'
import { AdvancedFilters } from '@/components/ui/AdvancedFilters'
import { Container, Item } from '@/types'
import { ColumnDef } from '@/components/ui/EnhancedList'
import { ColumnSettingsContent } from './ColumnSettingsModal'

interface ItemsFilterBarProps {
    searchTerm: string
    setSearchTerm: (term: string) => void
    filters: FilterState
    onFiltersChange: (filters: FilterState) => void
    containers: Container[]
    uniqueValues: {
        storageLocations: string[]
        cableColors: string[]
    }
    // Column settings props
    allColumnDefs: ColumnDef<Item>[]
    visibleColumnKeys: string[]
    setVisibleColumnKeys: (keys: string[]) => void
    columnOrder: string[]
    setColumnOrder: (order: string[]) => void
    columnOrderStorageKey: string
    columnVisibilityStorageKey: string
    orderedVisibleColumnKeys: string[]
    onExportCsv: () => void
    isExportingCsv?: boolean
}

export function ItemsFilterBar({
    searchTerm,
    setSearchTerm,
    filters,
    onFiltersChange,
    containers,
    uniqueValues,
    allColumnDefs,
    visibleColumnKeys,
    setVisibleColumnKeys,
    columnOrder,
    setColumnOrder,
    columnOrderStorageKey,
    columnVisibilityStorageKey,
    orderedVisibleColumnKeys,
    onExportCsv,
    isExportingCsv = false,
}: ItemsFilterBarProps) {
    return (
        <div className="hd-tools">
            <Input
                aria-label="備品検索"
                isClearable
                className="min-w-0"
                placeholder="名称・ラベル・型番で検索..."
                startContent={<Search size={17} />}
                value={searchTerm}
                onClear={() => setSearchTerm('')}
                onValueChange={setSearchTerm}
            />
            <div className="contents">
                <Button
                    size="sm"
                    variant="bordered"
                    aria-label="備品一覧CSV出力"
                    startContent={<Download size={16} />}
                    onPress={onExportCsv}
                    isLoading={isExportingCsv}
                >
                    CSV出力
                </Button>

                <AdvancedFilters
                    filters={filters}
                    onFiltersChange={onFiltersChange}
                    containers={containers}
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
                    <PopoverContent>
                        <ColumnSettingsContent
                            allColumnDefs={allColumnDefs}
                            visibleColumnKeys={visibleColumnKeys}
                            setVisibleColumnKeys={setVisibleColumnKeys}
                            columnOrder={columnOrder}
                            setColumnOrder={setColumnOrder}
                            columnOrderStorageKey={columnOrderStorageKey}
                            columnVisibilityStorageKey={columnVisibilityStorageKey}
                            orderedVisibleColumnKeys={orderedVisibleColumnKeys}
                        />
                    </PopoverContent>
                </Popover>
            </div>
        </div>
    )
}
