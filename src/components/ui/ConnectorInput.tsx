import { useId, useRef, useState } from 'react'
import { ChevronDown, ChevronUp, Plus, Search, X } from 'lucide-react'
import { useAllConnectors, useCreateConnector } from '@/hooks/useConnectors'
import { connectorKey, connectorMatches, splitConnector, withGender, type ConnectorGender } from '@/utils/connectors'
import { ConnectorIcon } from './ConnectorIcon'

const shortcuts = ['USB-C', 'USB-A', 'HDMI', 'DisplayPort', 'RJ45', '3.5mmオーディオ']

interface ConnectorInputProps {
  label: string
  values: string[]
  onChange: (values: string[]) => void
  inputValue: string
  onInputChange: (value: string) => void
  maxItems: number
}

export function ConnectorInput({ label, values, onChange, inputValue, onInputChange, maxItems }: ConnectorInputProps) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const selected = useRef<HTMLOListElement>(null)
  const [active, setActive] = useState(-1)
  const [expanded, setExpanded] = useState(false)
  const { data, isLoading, isError, refetch } = useAllConnectors()
  const create = useCreateConnector()
  const query = inputValue.trim()
  const connectors = data?.data ?? []
  const matches = connectors.filter(port => connectorMatches(port, query))
  const exact = matches.find(port => connectorKey(port.name) === connectorKey(query))
  const visible = expanded || query ? matches : [
    ...shortcuts.flatMap(name => matches.filter(port => port.name === name)),
    ...matches.filter(port => !shortcuts.includes(port.name)),
  ].slice(0, 6)
  const full = values.length >= maxItems
  const busy = create.isPending
  const tooLong = query.length > 100

  function changeInput(value: string) {
    setActive(-1)
    onInputChange(value)
    if (create.isError) create.reset()
  }

  function add(name: string) {
    if (!name || full) return
    onChange([...values, name])
    changeInput('')
    // Keep repeated taps in place. After typing, reveal the newly added end
    // above the sticky footer as long as the search field stays in view.
    if (query) requestAnimationFrame(() => {
      const last = selected.current?.lastElementChild
      if (last && input.current && last.getBoundingClientRect().bottom - input.current.getBoundingClientRect().top < window.innerHeight - 180) {
        last.scrollIntoView({ block: 'nearest' })
      }
    })
  }

  function move(index: number, offset: number) {
    const next = [...values]
    next.splice(index + offset, 0, next.splice(index, 1)[0])
    onChange(next)
  }

  return (
    <section className="hd-endpoints" aria-label={label}>
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="font-semibold text-sm">{label}</label>
        <span className="hd-caption" role="status">{values.length}/{maxItems} 端子</span>
      </div>
      {full ? <p className="hd-caption">上限の{maxItems}端子に達しました。</p> : <>
        <div className="hd-port-entry">
          <div className="hd-port-search">
            <Search size={16} />
            <input ref={input} id={id} role="combobox" value={inputValue} disabled={busy}
              autoComplete="off" aria-autocomplete="list" aria-expanded={!!visible.length}
              aria-controls={id + '-options'} aria-activedescendant={visible[active] ? id + '-' + active : undefined}
              placeholder="検索・直接入力" onChange={e => changeInput(e.target.value)}
              onKeyDown={e => {
                if (e.nativeEvent.isComposing || e.keyCode === 229) return
                if (e.key === 'Enter') {
                  e.preventDefault()
                  if (visible[active]) add(visible[active].name)
                  else if (!tooLong) add(exact?.name ?? query)
                } else if (e.key === 'Escape') {
                  e.preventDefault()
                  changeInput('')
                } else if (visible.length && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
                  e.preventDefault()
                  const next = e.key === 'ArrowDown'
                    ? (active + 1) % visible.length : (active <= 0 ? visible.length : active) - 1
                  setActive(next)
                  document.getElementById(id + '-' + next)?.scrollIntoView({ block: 'nearest' })
                }
              }}
            />
            {inputValue && <button type="button" aria-label="端子名の入力をクリア" disabled={busy}
              onClick={() => { changeInput(''); input.current?.focus() }}><X size={16} /></button>}
          </div>
          <button type="button" className="hd-btn" onClick={() => add(exact?.name ?? query)}
            disabled={busy || !query || tooLong}><Plus size={15} />追加</button>
        </div>
        {tooLong && <p role="alert">端子名は100文字以内で入力してください。</p>}
        {isLoading && <p role="status" className="hd-caption">候補を読み込み中…</p>}
        {isError && <p role="alert">候補を取得できません。端子名を直接入力できます。
          <button type="button" onClick={() => refetch()}>再試行</button></p>}
        {query && !tooLong && !exact && !isError && !isLoading && (
          <div className="hd-register-port">
            <span>「追加」はこの備品だけに反映されます。</span>
            <button type="button" disabled={busy} onClick={() => create.mutate({ name: query }, {
              onSuccess: created => add(created.name),
            })}>{busy ? '登録中…' : '共通候補に登録して追加'}</button>
          </div>
        )}
        {create.isError && <p role="alert">端子を登録できませんでした。入力を確認して再試行してください。</p>}
        <div className="hd-port-options" role="listbox" id={id + '-options'} aria-label="接続端子の候補">
          {visible.map((port, i) => (
            <button key={port.id} type="button" role="option" aria-selected={active === i} id={id + '-' + i}
              title={port.description || port.name} disabled={busy} onClick={() => add(port.name)}>
              <ConnectorIcon name={port.name} /><span>{port.name}</span>
            </button>
          ))}
        </div>
        <div className="hd-port-hint">
          <span>同じ端子も繰り返し選べます。</span>
          {!query && matches.length > 6 && <button type="button" aria-expanded={expanded}
            onClick={() => { setActive(-1); setExpanded(!expanded) }}>
            {expanded ? '候補を折りたたむ' : `すべて表示（${matches.length}件）`}
          </button>}
        </div>
      </>}
      {values.length > 0 && (
        <ol ref={selected} className="hd-endpoint-list">
          {values.map((value, index) => {
            const { name, gender } = splitConnector(value)
            const title = `${index + 1}番目の端子`
            return (
              <li key={index}>
                <span className="hd-port-number">{index + 1}</span>
                <ConnectorIcon name={name} />
                <b>{name}</b>
                <select aria-label={title + 'の形状'} value={gender} disabled={busy}
                  onChange={e => onChange(values.map((v, i) => i === index ? withGender(v, e.target.value as ConnectorGender) : v))}>
                  <option value="">指定なし</option>
                  <option value="male">オス</option>
                  <option value="female">メス</option>
                </select>
                <div>
                  {values.length > 1 && <>
                    <button type="button" aria-label={title + 'を前に移動'} disabled={busy || !index}
                      onClick={() => move(index, -1)}><ChevronUp size={16} /></button>
                    <button type="button" aria-label={title + 'を後ろに移動'} disabled={busy || index === values.length - 1}
                      onClick={() => move(index, 1)}><ChevronDown size={16} /></button>
                  </>}
                  <button type="button" aria-label={title + 'を削除'} disabled={busy}
                    onClick={() => onChange(values.filter((_, i) => index !== i))}><X size={16} /></button>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
