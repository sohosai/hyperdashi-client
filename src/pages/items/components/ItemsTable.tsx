import { useWorkspace } from '@/components/layout/Layout'
import { ItemStatus } from '@/components/ui/StatusBadge'
import { InventoryImage } from '@/components/ui/InventoryImage'
import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
    Button,
    Chip,
    SortDescriptor,
    Selection,
    Pagination,
    Select,
    SelectItem,
} from '@heroui/react'
import { Eye, Edit, Users, Undo, RotateCcw, Trash2, Package } from 'lucide-react'
import { Item, Container } from '@/types'
import {
    useUpdateItem,
    useReturnItem,
    useDisposeItem,
    useUndisposeItem,
} from '@/hooks'
import { EnhancedList, ColumnDef } from '@/components/ui/EnhancedList'
import { EditableCell } from '@/components/ui/EditableCell'
import { CableVisualization } from '@/components/ui/CableVisualization'
import { ConnectionVisualization } from '@/components/ui/ConnectionVisualization'
import { EditableContainerCell } from './EditableContainerCell'

interface ItemsTableProps {
    items: Item[]
    columns: ColumnDef<Item>[]
    isLoading: boolean
    sortDescriptor: SortDescriptor
    onSortChange: (descriptor: SortDescriptor) => void
    selectionKeys: Selection
    onSelectionChange: (keys: Selection) => void
    containers: Container[]
    total: number
    page: number
    perPage: number
    setPage: (page: number) => void
    setPerPage: (perPage: number) => void
    totalPages: number
}

export function ItemsTable({
    items,
    columns,
    isLoading,
    sortDescriptor,
    onSortChange,
    selectionKeys,
    onSelectionChange,
    containers,
    total,
    page,
    perPage,
    setPage,
    setPerPage,
    totalPages,
}: ItemsTableProps) {
    const { pathname, search } = useLocation()
    const origin = { list: pathname + search }
    const { confirm } = useWorkspace()
    const returnItem = useReturnItem()
    const updateItemMutation = useUpdateItem()
    const disposeItemMutation = useDisposeItem()
    const undisposeItemMutation = useUndisposeItem()

    const actionError = returnItem.error || updateItemMutation.error || disposeItemMutation.error || undisposeItemMutation.error
    const handleUpdate = (id: string, field: keyof Item, value: string | null) => {
        updateItemMutation.mutate({ id, data: { [field]: value } })
    }

    const renderCell = (item: Item, columnKey: React.Key) => {
        const cellValue = item[columnKey as keyof Item]

        switch (columnKey) {
            case 'name':
                return (
                    <EditableCell value={item.name} onSave={(value) => handleUpdate(item.id, 'name', value)}>
                        <span className="font-semibold">{item.name}</span>
                    </EditableCell>
                )
            case 'label_id':
                return (
                    <EditableCell value={item.label_id} onSave={(value) => handleUpdate(item.id, 'label_id', value)}>
                        <span className="font-mono">{item.label_id}</span>
                    </EditableCell>
                )
            case 'model_number':
                return (
                    <EditableCell value={item.model_number || ''} onSave={(value) => handleUpdate(item.id, 'model_number', value)}>
                        <span>{item.model_number}</span>
                    </EditableCell>
                )
            case 'storage_location': {
                // Disable editing if storage_type is "container"
                const isLocationEditable = item.storage_type !== "container";
                if (!isLocationEditable) {
                    return (
                        <Chip size="sm" variant="flat" color="default">
                            {item.storage_location ? item.storage_location : '保管場所未設定'}
                        </Chip>
                    );
                }
                return (
                    <EditableCell
                        value={item.storage_location || ''}
                        onSave={(value) => handleUpdate(item.id, 'storage_location', value)}
                    >
                        <Chip size="sm" variant="flat" color="default">
                            {item.storage_location ? item.storage_location : '保管場所未設定'}
                        </Chip>
                    </EditableCell>
                );
            }
            case 'container_id': {
                const containerId = item.storage_type === 'container' ? item.container_id : undefined
                const container = containers.find(c => c.id === containerId)
                return (
                    <EditableContainerCell
                        value={containerId || ''}
                        onSave={value => updateItemMutation.mutate({
                            id: item.id,
                            data: {
                                container_id: value || null,
                                storage_type: value ? 'container' : 'location',
                                storage_location: containers.find(c => c.id === value)?.location || null,
                            },
                        })}
                        containers={containers}
                    >
                        <div className="flex items-center gap-2">
                            <Package size={16} className="text-default-500" />
                            {container?.name || containerId || '-'}
                        </div>
                    </EditableContainerCell>
                );
            }
            case 'remarks':
                return (
                    <EditableCell value={item.remarks || ''} onSave={(value) => handleUpdate(item.id, 'remarks', value.trim() === '' ? null : value)}>
                        <span>{item.remarks}</span>
                    </EditableCell>
                )
            case 'purchase_year':
                return item.purchase_year ?? '-'
            case 'is_depreciation_target':
                return item.is_depreciation_target ? '対象' : '対象外'
            case 'storage_type':
                return item.storage_type === 'container' ? 'コンテナ' : '保管場所'
            case 'qr_code_type':
                return item.qr_code_type === 'qr' ? 'QRコード' : item.qr_code_type === 'barcode' ? 'バーコード' : 'なし'
            case 'created_at':
                if (!item.created_at) return '-'
                const createdDate = new Date(item.created_at)
                const cYyyy = createdDate.getFullYear()
                const cMm = String(createdDate.getMonth() + 1).padStart(2, '0')
                const cDd = String(createdDate.getDate()).padStart(2, '0')
                return `${cYyyy}/${cMm}/${cDd}`
            case 'updated_at':
                if (!item.updated_at) return '-'
                const updatedDate = new Date(item.updated_at)
                const uYyyy = updatedDate.getFullYear()
                const uMm = String(updatedDate.getMonth() + 1).padStart(2, '0')
                const uDd = String(updatedDate.getDate()).padStart(2, '0')
                return `${uYyyy}/${uMm}/${uDd}`
            case 'image_url':
                if (!item.image_url) return '-'
                return (
                    <div className="flex items-center">
                        <InventoryImage expandable thumbnail
                            src={item.image_url}
                            alt={item.name}
                            className="w-10 h-10 object-cover rounded border cursor-pointer hover:opacity-80 transition-opacity"
                        />
                    </div>
                )
            case 'is_disposed':
                return <ItemStatus item={item} />
            case 'connection_names':
                if (!item.connection_names || item.connection_names.length === 0) {
                    return <span className="text-default-400">-</span>
                }
                return (
                    <ConnectionVisualization
                        connections={item.connection_names}
                        size="sm"
                    />
                )
            case 'cable_color_pattern':
                if (!item.cable_color_pattern || item.cable_color_pattern.length === 0) {
                    return <span className="text-default-400">-</span>
                }
                return (
                    <CableVisualization
                        colorNames={item.cable_color_pattern}
                        size="sm"
                        showLabels={false}
                    />
                )
            case 'actions':
                return (
                    <div className="hd-row-actions">
                        <Button as={Link} state={origin} to={`/items/${item.id}`} isIconOnly size="sm" variant="light" aria-label={item.name + 'の詳細'} title="詳細">
                            <Eye size={16} />
                        </Button>
                        <Button as={Link} state={origin} to={`/items/${item.id}/edit`} isIconOnly size="sm" variant="light" color="primary" aria-label={item.name + 'を編集'} title="編集">
                            <Edit size={16} />
                        </Button>
                        {!item.is_disposed && !item.is_on_loan && (
                            <Button
                                as={Link} state={origin}
                                to={`/loans/new?item_id=${item.id}`}
                                size="sm"
                                variant="flat"
                                color="primary"
                                title="貸出"
                                startContent={<Users size={14} />}
                                className="text-xs"
                            >
                                貸出
                            </Button>
                        )}
                        {item.is_on_loan && (
                            <Button size="sm" variant="flat" color="warning" title="返却" startContent={<Undo size={14} />}
                                onPress={() => confirm({
                                    action: '返却', subject: `「${item.name}」（${item.label_id}）`,
                                    onConfirm: () => returnItem.mutate({ itemId: item.id }),
                                })}
                                isDisabled={returnItem.isPending}
                                isLoading={returnItem.isPending && 'itemId' in returnItem.variables && returnItem.variables.itemId === item.id}>
                                返却
                            </Button>
                        )}
                        {item.is_disposed ? (
                            <Button isIconOnly size="sm" variant="light" color="success" title="復元" aria-label={item.name + 'を復元'} onPress={() => undisposeItemMutation.mutate(item.id)} isLoading={undisposeItemMutation.isPending && undisposeItemMutation.variables === item.id}>
                                <RotateCcw size={16} />
                            </Button>
                        ) : (
                            <Button isIconOnly size="sm" variant="light" color="danger" title="廃棄" aria-label={item.name + 'を廃棄'}
                                onPress={() => confirm({
                                    action: '廃棄', subject: `「${item.name}」（${item.label_id}）`,
                                    onConfirm: () => disposeItemMutation.mutate(item.id),
                                })} isDisabled={item.is_on_loan || disposeItemMutation.isPending} isLoading={disposeItemMutation.isPending && disposeItemMutation.variables === item.id}>
                                <Trash2 size={16} />
                            </Button>
                        )}
                    </div>
                )
            default:
                return cellValue as React.ReactNode
        }
    }

    const renderCard = (item: Item) => (
        <div className="flex flex-col gap-2">
            <Link className="font-semibold text-base break-words" state={origin} to={`/items/${item.id}`}>{item.name}</Link>
            <div className="text-sm text-default-500">{item.label_id}</div>
            <div className="flex flex-wrap items-center gap-2">
                {renderCell(item, 'is_disposed')}
                <span className="text-sm text-default-600">{item.storage_location || '保管場所未設定'}</span>
            </div>
            {item.storage_type === 'container' && <div className="text-sm">コンテナ: {containers.find(c => c.id === item.container_id)?.name || item.container_id}</div>}
            {!!item.connection_names?.length && renderCell(item, 'connection_names')}
            {!!item.cable_color_pattern?.length && renderCell(item, 'cable_color_pattern')}
            <div className="flex justify-end">
                {renderCell(item, 'actions')}
            </div>
        </div>
    )

    return (
        <div className="hd-table-panel">
            {actionError && <p role="alert" className="text-danger p-2">操作に失敗しました。{actionError.message}</p>}
            <EnhancedList<Item>
                items={items}
                columns={columns}
                isLoading={isLoading}
                sortDescriptor={sortDescriptor}
                onSortChange={onSortChange}
                renderCell={renderCell}
                renderCard={renderCard}
                emptyContent={<p>備品が見つかりません</p>}
                selectionMode="multiple"
                selectedKeys={selectionKeys}
                onSelectionChange={onSelectionChange}
            />
            {total > 0 && (
                <div className="hd-pagination">
                    <div className="flex flex-wrap justify-center items-center gap-2 text-sm text-default-500">
                        <span>
                            {total}件中 {(page - 1) * perPage + 1}-{Math.min(page * perPage, total)}件を表示
                        </span>
                        <Select
                            size="sm"
                            className="w-20"
                            disallowEmptySelection
                            aria-label="表示件数"
                            selectedKeys={new Set([perPage.toString()])}
                            onSelectionChange={(keys) => {
                                const value = Array.from(keys)[0] as string
                                setPerPage(Number(value))
                            }}
                        >
                            <SelectItem key="10">10</SelectItem>
                            <SelectItem key="20">20</SelectItem>
                            <SelectItem key="50">50</SelectItem>
                            <SelectItem key="100">100</SelectItem>
                        </Select>
                        <span className="text-sm text-default-500">件/ページ</span>
                    </div>
                    {totalPages > 1 && <Pagination
                        isCompact
                        showControls
                        aria-label="備品一覧のページ"
                        color="primary"
                        page={page}
                        total={totalPages}
                        onChange={(newPage) => {
                            setPage(newPage)
                            window.scrollTo({ top: 0 })
                        }}
                    />}
                </div>
            )}
        </div>
    )
}
