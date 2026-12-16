import React, { useId } from 'react'
import { Input } from '@heroui/react'

interface SingleLocationInputProps {
  label: string
  placeholder?: string
  value: string
  onChange: (value: string) => void
  suggestions?: string[]
  isReadOnly?: boolean
  description?: string
  /** 表示をエラー状態にする */
  isInvalid?: boolean
  /** エラーメッセージ */
  errorMessage?: string
  /** 必須入力フラグ */
  isRequired?: boolean
  /** サイズ指定 */
  size?: 'sm' | 'md' | 'lg'
  /** 入力不可状態 */
  isDisabled?: boolean
}

export const SingleLocationInput: React.FC<SingleLocationInputProps> = ({
  label,
  placeholder,
  value,
  onChange,
  suggestions = [],
  isReadOnly = false,
  description,
  isInvalid = false,
  errorMessage,
  isRequired = false,
  size = 'md',
  isDisabled = false,
}) => {
  const listId = useId()

  // Suggestions must never replace free text when the user tabs to the next field.
  return (
    <>
      <Input
        label={label}
        placeholder={placeholder}
        value={value}
        onValueChange={onChange}
        list={listId}
        description={description}
        isReadOnly={isReadOnly}
        className="w-full"
        variant="bordered"
        isInvalid={isInvalid}
        errorMessage={errorMessage}
        isRequired={isRequired}
        size={size}
        isDisabled={isDisabled}
      />
      <datalist id={listId}>
        {suggestions.map(location => <option key={location} value={location} />)}
      </datalist>
    </>
  )
}