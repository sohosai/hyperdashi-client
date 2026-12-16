import { useEffect, useState } from 'react'
import { Modal, ModalContent, ModalHeader, ModalBody } from '@heroui/react'
import { Archive, Package, Search, CornerDownLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useItems, useContainers } from '@/hooks'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'

export function QuickSearch({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const [input, setInput] = useState('')
  const [index, setIndex] = useState(0)
  const term = useDebouncedValue(input.trim())
  const items = useItems({ search: term, per_page: 6, sort_by: 'updated_at', sort_order: 'desc' })
  const containers = useContainers({ include_disposed: true })
  const waiting = term !== input.trim() || items.isLoading || containers.isLoading
  const results = [
    ...(items.data?.data ?? []).map(item => ({
      to: '/items/' + item.id, name: item.name, id: item.label_id, icon: Package,
      type: '備品', detail: item.is_disposed ? '廃棄済み' : item.is_on_loan ? '貸出中' : item.storage_location,
    })),
    ...(containers.data?.containers ?? [])
      .filter(box => [box.id, box.name, box.location].some(value => value?.toLowerCase().includes(term.toLowerCase())))
      .slice(0, 4)
      .map(box => ({
        to: '/containers/' + encodeURIComponent(box.id), name: box.name, id: box.id, icon: Archive,
        type: 'コンテナ', detail: box.is_disposed ? '廃棄済み' : box.location,
      })),
  ].sort((a, b) => Number(b.id === term) - Number(a.id === term))
  const selected = Math.min(index, results.length - 1)
  useEffect(() => {
    document.getElementById(`result-${selected}`)?.scrollIntoView({ block: 'nearest' })
  }, [selected, waiting])
  const go = (to: string) => {
    onClose()
    navigate(to)
  }
  return (
    <Modal isOpen onClose={onClose} placement="top" size="xl" scrollBehavior="inside">
      <ModalContent>
        <ModalHeader className="pr-12">
          <div className="flex items-center gap-3 w-full">
            <Search size={20} />
            <input
              autoFocus type="search" role="combobox" aria-label="横断検索" aria-expanded="true"
              aria-controls="hd-results" aria-activedescendant={!waiting && selected >= 0 ? `result-${selected}` : undefined}
              autoComplete="off" placeholder="名前・ラベルID・型番で検索"
              className="flex-1 min-w-0 bg-transparent outline-none font-normal text-base"
              value={input}
              onChange={e => { setIndex(0); setInput(e.target.value) }}
              onKeyDown={e => {
                if (e.nativeEvent.isComposing || waiting || !results.length) return
                if (e.key === 'Enter') go(results[selected].to)
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault()
                  setIndex((selected + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length)
                }
              }}
            />
          </div>
        </ModalHeader>
        <ModalBody className="px-3 pb-4">
          <p className="hd-caption px-3" role="status">
            {waiting ? '検索中…' : items.isError || containers.isError ? '検索結果の一部を取得できませんでした'
              : !results.length ? '該当する備品やコンテナはありません' : term ? '検索結果' : '最近の備品・コンテナ'}
          </p>
          <div id="hd-results" role="listbox" aria-label="検索結果">
            {!waiting && results.map(({ to, icon: Icon, type, name, id, detail }, i) =>
              <button type="button" role="option" tabIndex={-1} aria-selected={selected === i}
                key={to} id={`result-${i}`} className="hd-result" onClick={() => go(to)} onMouseMove={() => setIndex(i)}>
                <Icon size={19} />
                <span className="min-w-0 flex-1 text-left">
                  <strong>{name}</strong>
                  <small>{[type, id, detail].filter(Boolean).join(' · ')}</small>
                </span>
                {selected === i && <CornerDownLeft size={16} />}
              </button>)}
          </div>
          {term && !waiting && <button className="hd-btn" onClick={() => go('/items?' + new URLSearchParams({ search: term }))}>
            備品一覧で検索
          </button>}
        </ModalBody>
      </ModalContent>
    </Modal>
  )
}
