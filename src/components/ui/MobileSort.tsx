import { Button, type SortDescriptor } from '@heroui/react'

interface MobileSortProps {
  columns: { key: PropertyKey; label: string; sortable?: boolean }[]
  value: SortDescriptor
  onChange: (descriptor: SortDescriptor) => void
}

export function MobileSort({ columns, value, onChange }: MobileSortProps) {
  const ascending = value.direction === 'ascending'
  return (
    <div className="flex items-center gap-2 text-sm">
      <span>並べ替え</span>
      <select
        aria-label="並べ替え"
        className="min-w-0 flex-1 bg-content1 border border-divider rounded-lg p-2"
        value={String(value.column)}
        onChange={event => onChange({ ...value, column: event.target.value })}
      >
        {columns.filter(column => column.sortable).map(column =>
          <option key={String(column.key)} value={String(column.key)}>{column.label}</option>)}
      </select>
      <Button size="sm" variant="flat" onPress={() =>
        onChange({ ...value, direction: ascending ? 'descending' : 'ascending' })}>
        {ascending ? '昇順' : '降順'}
      </Button>
    </div>
  )
}
