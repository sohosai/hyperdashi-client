import { useState, useEffect, useId } from 'react'
import { Input } from '@heroui/react'

interface EditableCellProps {
  value: string;
  onSave: (value: string) => void;
  suggestions?: string[];
  children: React.ReactNode;
}

export function EditableCell({ value, onSave, children, suggestions }: EditableCellProps) {
  const listId = useId()
  const [isEditing, setIsEditing] = useState(false)
  const [currentValue, setCurrentValue] = useState(value)

  useEffect(() => {
    setCurrentValue(value)
  }, [value])

  const handleDoubleClick = () => {
    setIsEditing(true)
  }

  const handleSave = () => {
    if (currentValue !== value) {
      onSave(currentValue)
    }
    setIsEditing(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Enter') {
      handleSave()
    } else if (e.key === 'Escape') {
      setCurrentValue(value)
      setIsEditing(false)
    }
  }

  if (isEditing) {
    return (
      <>
        <Input
          list={suggestions ? listId : undefined}
          autoFocus
          aria-label={suggestions ? '場所' : 'セルを編集'}
          value={currentValue}
          onValueChange={setCurrentValue}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          size="sm"
          className="w-full min-w-[120px]"
        />
        {suggestions && (
          <datalist id={listId}>
            {suggestions.map(value => <option key={value} value={value} />)}
          </datalist>
        )}
      </>
    )
  }

  return (
    <div data-editable title="ダブルクリックで編集" onDoubleClick={handleDoubleClick}>
      {children}
    </div>
  )
}