import { useState, type ReactNode } from 'react'
import { Button, Chip, Popover, PopoverContent, PopoverTrigger } from '@heroui/react'
import { Filter, X } from 'lucide-react'

interface FilterPopoverProps {
  count: number
  onClear: () => void
  children: ReactNode
}

export function FilterPopover({ count, onClear, children }: FilterPopoverProps) {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <Popover isOpen={isOpen} onOpenChange={setIsOpen} placement="bottom-start" shouldCloseOnScroll={false}>
      <PopoverTrigger>
        <Button variant="bordered" size="sm" startContent={<Filter size={16} />}>
          フィルタ
          {count > 0 && <Chip size="sm" color="primary" className="min-w-5 h-5 text-xs">{count}</Chip>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 max-w-[94vw]">
        <div className="w-full p-3" onKeyDownCapture={event => {
          // An isClearable input otherwise clears its value before the popover closes.
          if (event.key !== 'Escape' || event.nativeEvent.isComposing || !(event.target instanceof HTMLInputElement)) return
          event.preventDefault()
          event.stopPropagation()
          setIsOpen(false)
        }}>
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-semibold">詳細フィルタ</h3>
            <Button size="sm" variant="light" isDisabled={!count} startContent={<X size={15} />}
              onPress={() => { onClear(); setIsOpen(false) }}>
              詳細条件をクリア
            </Button>
          </div>
          <div className="space-y-3 max-h-[52dvh] overflow-y-auto">{children}</div>
          <Button fullWidth size="sm" className="mt-3" onPress={() => setIsOpen(false)}>閉じる</Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
