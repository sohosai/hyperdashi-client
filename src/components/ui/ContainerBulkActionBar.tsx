import { Button } from '@heroui/react'
import { Trash2, X, RotateCcw } from 'lucide-react'

interface ContainerBulkActionBarProps {
  selectedCount: number;
  onSelectPage?: () => void;
  isPending: boolean;
  onClearSelection: () => void;
  onDispose: () => void;
  onUndispose: () => void;
}

export function ContainerBulkActionBar({
  selectedCount,
  onSelectPage,
  isPending,
  onClearSelection,
  onDispose,
  onUndispose,
}: ContainerBulkActionBarProps) {
  if (selectedCount === 0) {
    return null
  }

  return (
    <div className="hd-bulk fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-max max-w-[96vw]">
      <div className="bg-background border rounded-lg shadow-lg p-3 flex flex-wrap justify-center items-center gap-2">
        <div className="text-sm font-semibold whitespace-nowrap">
          {selectedCount}件選択中
        </div>
        {onSelectPage && (
          <button className="hd-select-page" disabled={isPending} aria-label="表示中のコンテナをすべて選択"
            onClick={onSelectPage}>表示中を全選択</button>
        )}
        
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            size="sm"
            variant="flat"
            color="danger"
            startContent={<Trash2 size={16} />}
            isDisabled={isPending}
            onPress={onDispose}
          >
            廃棄
          </Button>
          
          <Button
            size="sm"
            variant="flat"
            color="success"
            startContent={<RotateCcw size={16} />}
            isDisabled={isPending}
            onPress={onUndispose}
          >
            復元
          </Button>
        </div>

        <Button
          isIconOnly
          size="sm"
          variant="light"
          isDisabled={isPending}
          onPress={onClearSelection}
          aria-label="選択を解除"
        >
          <X size={16} />
        </Button>
      </div>
    </div>
  )
}