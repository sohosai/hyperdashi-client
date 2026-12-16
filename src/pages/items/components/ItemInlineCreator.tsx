import { useState } from 'react'
import { Input } from '@heroui/react'
import { InlineCreateRow } from '@/components/ui/InlineCreateRow'

export function ItemInlineCreator({ onSave }: {
  onSave: (value: { name: string; label_id: string }) => Promise<void>
}) {
  const [name, setName] = useState('')
  const [labelId, setLabelId] = useState('')

  return (
    <InlineCreateRow
      title="名前とラベルIDだけで追加"
      labelId={labelId}
      canSave={!!name.trim() && !!labelId.trim()}
      onSave={async () => {
        await onSave({ name: name.trim(), label_id: labelId.trim() })
        setName('')
        setLabelId('')
      }}
    >
      {isSaving => (
        <>
          <Input autoFocus isRequired label="備品名" aria-label="備品名" size="sm"
            value={name} onValueChange={setName} isDisabled={isSaving} />
          <Input isRequired label="ラベルID" aria-label="ラベルID" size="sm"
            value={labelId} onValueChange={setLabelId} isDisabled={isSaving} />
        </>
      )}
    </InlineCreateRow>
  )
}
