import { Button, Select, SelectItem } from '@heroui/react'
import { Trash2, X, RotateCcw } from 'lucide-react'
import { Container } from '@/types'

interface BulkActionBarProps {
  selectedCount: number;
  onSelectPage?: () => void;
  includesLoan: boolean;
  isPending: boolean;
  onClearSelection: () => void;
  onDispose: () => void;
  onUndispose: () => void;
  onMoveToContainer: (containerId: string) => void;
  containers: Container[];
}

export function BulkActionBar({
  selectedCount,
  onSelectPage,
  includesLoan,
  isPending,
  onClearSelection,
  onDispose,
  onUndispose,
  onMoveToContainer,
  containers,
}: BulkActionBarProps) {
  if (selectedCount === 0) {
    return null
  }

  return (
    <div className="hd-bulk fixed bottom-3 left-1/2 -translate-x-1/2 z-50 w-[94vw] max-w-sm sm:w-max sm:max-w-[96vw]">
      <div className="rounded-xl p-2 flex flex-wrap sm:flex-nowrap items-center gap-2">
        <span className="flex-1 text-sm font-semibold whitespace-nowrap px-2">{selectedCount}件選択中</span>
        {onSelectPage && (
          <button className="hd-select-page" disabled={isPending} aria-label="表示中の備品をすべて選択"
            onClick={onSelectPage}>表示中を全選択</button>
        )}
        <Button
          isIconOnly size="sm" variant="light" aria-label="選択を解除"
          className="sm:order-last"
          isDisabled={isPending}
          onPress={onClearSelection}
        >
          <X size={16} />
        </Button>
        <div className="flex gap-2 w-full sm:w-auto">
          <Button size="sm" variant="flat" color="danger" className="flex-1"
            startContent={<Trash2 size={16} />} isDisabled={isPending || includesLoan}
            title={includesLoan ? '貸出中の備品は返却後に廃棄できます' : undefined} onPress={onDispose}>
            一括廃棄
          </Button>
          <Button size="sm" variant="flat" color="success" className="flex-1"
            startContent={<RotateCcw size={16} />} isDisabled={isPending} onPress={onUndispose}>
            一括復元
          </Button>
        </div>
        <Select
          placeholder="コンテナに移動..."
          size="sm"
          className="w-full sm:w-48"
          aria-label="コンテナ選択"
          isDisabled={isPending}
          selectedKeys={[]}
          onSelectionChange={keys => {
            const containerId = Array.from(keys)[0]
            if (containerId) onMoveToContainer(String(containerId))
          }}
        >
          {containers.map(container => (
            <SelectItem key={container.id} textValue={container.name}>
              {container.name} - {container.location || '場所未設定'}
            </SelectItem>
          ))}
        </Select>
      </div>
    </div>
  )
}