import { Link, useLocation } from 'react-router-dom'
import { Plus } from 'lucide-react'

export function ListHeading({ title, count, to, action }: {
  title: string; count?: number; to: string; action: string
}) {
  const { pathname, search } = useLocation()
  return (
    <div className="hd-title">
      <div>
        <h1>{title}</h1>
        {count != null && <span className="hd-sub">{count.toLocaleString('ja-JP')}件</span>}
      </div>
      <Link to={to} state={{ list: pathname + search }} className="hd-btn hd-add">
        <Plus size={16} />{action}
      </Link>
    </div>
  )
}

export function StatusFilter<T extends string>({ value, options, onChange }: {
  value?: T; options: Record<T, string>; onChange: (next?: T) => void
}) {
  return (
    <div className="hd-segments" role="group" aria-label="状態で絞り込み">
      <button aria-pressed={!value || value === 'all'} onClick={() => onChange()}>すべて</button>
      {(Object.keys(options) as T[]).map(key =>
        <button key={key} aria-pressed={value === key} onClick={() => onChange(key)}>{options[key]}</button>)}
    </div>
  )
}
