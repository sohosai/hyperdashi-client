import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@heroui/react'
import { Plus } from 'lucide-react'
import { duplicateLabelMessage, idCheckService } from '@/services/idCheck'

interface InlineCreateRowProps {
  title: string
  labelId: string
  canSave: boolean
  onSave: () => Promise<void>
  children: (isSaving: boolean) => ReactNode
}

export function InlineCreateRow({ title, labelId, canSave, onSave, children }: InlineCreateRowProps) {
  const row = useRef<HTMLDivElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    row.current?.scrollIntoView({ block: 'nearest' })
  }, [expanded, error])

  const save = async () => {
    if (isSaving || !canSave) return
    setIsSaving(true)
    setError('')
    try {
      if (labelId.trim()) {
        const check = await idCheckService.checkGlobalId(labelId.trim())
        if (check.exists) {
          setError(duplicateLabelMessage(check.duplicates))
          return
        }
      }
      await onSave()
      setExpanded(false)
    } catch {
      setError('登録できませんでした。入力内容と通信状態を確認して、もう一度お試しください。')
    } finally {
      setIsSaving(false)
    }
  }

  if (!expanded) {
    return (
      <Button variant="light" color="default" className="w-full justify-start p-2"
        startContent={<Plus size={16} />} onPress={() => { setError(''); setExpanded(true) }}>
        {title}
      </Button>
    )
  }

  return (
    <div ref={row} className="hd-inline-row" onChange={() => setError('')} onKeyDown={event => {
      if (event.nativeEvent.isComposing || isSaving || !(event.target instanceof HTMLInputElement)) return
      if (event.key === 'Escape') setExpanded(false)
      if (event.key === 'Enter' && !event.target.list) void save()
    }}>
      {error && <p role="alert" className="w-full text-danger text-sm">{error}</p>}
      {children(isSaving)}
      <div className="flex gap-2 ml-auto">
        <Button size="sm" variant="flat" isDisabled={isSaving} onPress={() => setExpanded(false)}>閉じる</Button>
        <Button size="sm" color="primary" isLoading={isSaving} isDisabled={!canSave} onPress={save}>保存</Button>
      </div>
    </div>
  )
}
