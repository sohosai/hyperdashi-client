import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Button, Input, Modal, ModalBody, ModalContent, ModalFooter, ModalHeader, Pagination, Textarea,
} from '@heroui/react'
import { ArrowRight, Pencil, Plug, Plus, Search, Trash2, X } from 'lucide-react'
import { ConnectorIcon } from '@/components/ui/ConnectorIcon'
import {
  useAllConnectors, useCreateConnector, useDeleteConnector, useUpdateConnector,
} from '@/hooks/useConnectors'
import { connectorKey, connectorMatches } from '@/utils/connectors'
import type { Connector } from '@/types'
import './connectors.css'

type Action = { kind: 'create' } | { kind: 'edit' | 'delete'; port: Connector }
const perPage = 20
const byName = new Intl.Collator('ja', { numeric: true, sensitivity: 'base' })

function results(ports: Connector[], search: string, newest: boolean) {
  return ports.filter(port => connectorMatches(port, search)).sort((a, b) =>
    newest ? b.id - a.id : byName.compare(a.name, b.name))
}

export function ConnectorsList() {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const newest = params.get('sort') === 'new'
  const [action, setAction] = useState<Action>()
  const { data, isLoading, isError, refetch } = useAllConnectors()
  const ports = data?.data ?? []
  const filtered = results(ports, query, newest)
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage))
  const page = Math.max(1, Math.min(totalPages, Math.floor(Number(params.get('page'))) || 1))
  const start = (page - 1) * perPage

  function change(search: string, recent: boolean, nextPage = 1) {
    const next = new URLSearchParams()
    if (search) next.set('q', search)
    if (recent) next.set('sort', 'new')
    if (nextPage > 1) next.set('page', String(nextPage))
    setParams(next, { replace: true })
  }

  function showSaved(saved: Connector) {
    const search = connectorMatches(saved, query) ? query : ''
    const updated = [...ports.filter(port => port.id !== saved.id), saved]
    const index = results(updated, search, newest).findIndex(port => port.id === saved.id)
    change(search, newest, Math.floor(index / perPage) + 1)
  }

  return (
    <div className="hd-catalog">
      <div className="hd-title">
        <div><h1>接続端子管理</h1>{data && <span className="hd-sub">{data.total}件</span>}</div>
        <button className="hd-btn hd-add" disabled={!data} onClick={() => setAction({ kind: 'create' })}>
          <Plus size={16} />端子を登録
        </button>
      </div>
      <div className="hd-catalog-tools">
        <div className="hd-port-search">
          <Search size={17} />
          <input type="search" aria-label="接続端子を検索" placeholder="端子名・説明で検索" value={query}
            onChange={event => change(event.target.value, newest)} />
          {query && <button aria-label="検索をクリア" onClick={() => change('', newest)}><X size={16} /></button>}
        </div>
        <div className="hd-segments" role="group" aria-label="接続端子の並べ替え">
          <button aria-pressed={!newest} onClick={() => change(query, false)}>名前順</button>
          <button aria-pressed={newest} onClick={() => change(query, true)}>新しい順</button>
        </div>
        <span role="status" className={query || isLoading ? "hd-caption hd-search-count" : "hd-caption"}>
          {isLoading ? '読み込み中…' : isError ? '' : query ? filtered.length + '件一致' : '備品の「接続・配線情報」で選べる端子です。'}
        </span>
      </div>
      {isError && <section className="hd-panel hd-empty" role="alert">
        接続端子を取得できませんでした。
        <button className="hd-btn" onClick={() => refetch()}>再読み込み</button>
      </section>}
      {!isLoading && !isError && filtered.length === 0 && (
        <div className="hd-panel hd-empty">
          <Plug size={26} />
          {query ? '条件に合う端子がありません' : '登録されている端子はありません'}
          {query && <button className="hd-btn" onClick={() => change('', newest)}>検索をクリア</button>}
        </div>
      )}
      <ul className="hd-catalog-list" aria-label="接続端子一覧">
        {filtered.slice(start, start + perPage).map(port => (
          <li className="hd-panel" key={port.id}>
            <div className="hd-port-info">
              <ConnectorIcon name={port.name} />
              <div>
                <h2>{port.name}</h2>
                {port.description && <p>{port.description}</p>}
              </div>
            </div>
            <div className="hd-port-actions">
              <Link aria-label={port.name + 'の備品を検索'}
                to={'/items?' + new URLSearchParams({ connection_names: port.name })}>
                備品を検索 <ArrowRight size={14} />
              </Link>
              <button aria-label={port.name + 'を編集'} title="編集" onClick={() => setAction({ kind: 'edit', port })}>
                <Pencil size={16} />
              </button>
              <button aria-label={port.name + 'を削除'} title="削除" onClick={() => setAction({ kind: 'delete', port })}>
                <Trash2 size={16} />
              </button>
            </div>
          </li>
        ))}
      </ul>
      {totalPages > 1 && (
        <div className="hd-pagination">
          <span className="hd-caption">{filtered.length}件中 {start + 1}–{Math.min(start + perPage, filtered.length)}件</span>
          <Pagination isCompact showControls aria-label="接続端子のページ" page={page} total={totalPages}
            onChange={next => { change(query, newest, next); window.scrollTo({ top: 0 }) }} />
        </div>
      )}
      {action && <ConnectorDialog action={action} ports={ports} onClose={() => setAction(undefined)}
        onSave={showSaved} onDelete={() => change(query, newest, filtered.length === start + 1 ? page - 1 : page)} />}
    </div>
  )
}

function ConnectorDialog({ action, ports, onClose, onSave, onDelete }: {
  action: Action
  ports: Connector[]
  onClose: () => void
  onSave: (port: Connector) => void
  onDelete: () => void
}) {
  const port = action.kind === 'create' ? undefined : action.port
  const removing = action.kind === 'delete'
  const [name, setName] = useState(port?.name ?? '')
  const [description, setDescription] = useState(port?.description ?? '')
  const [error, setError] = useState('')
  const create = useCreateConnector()
  const update = useUpdateConnector()
  const remove = useDeleteConnector()
  const pending = create.isPending || update.isPending || remove.isPending
  const duplicate = ports.find(p => p.id !== port?.id && connectorKey(p.name) === connectorKey(name))
  const invalid = !name.trim() || duplicate || name.trim().length > 100 || description.length > 500
  const verb = removing ? '削除' : port ? '編集' : '登録'
  const renamed = port && name.trim() !== port.name

  async function submit() {
    if (pending || (!removing && invalid)) return
    setError('')
    try {
      if (action.kind === 'delete') {
        await remove.mutateAsync(action.port.id)
        onDelete()
      } else {
        const payload = { name: name.trim(), description: description.trim() }
        onSave(port
          ? await update.mutateAsync({ id: port.id, data: payload })
          : await create.mutateAsync(payload))
      }
      onClose()
    } catch {
      setError(`接続端子を${verb}できませんでした。もう一度お試しください。`)
    }
  }

  return (
    <Modal isOpen onClose={onClose} isDismissable={!pending} isKeyboardDismissDisabled={pending}
      hideCloseButton={pending} placement="center" scrollBehavior="inside">
      <ModalContent>
        <form className="hd-port-dialog" onSubmit={e => { e.preventDefault(); void submit() }}>
          <ModalHeader>接続端子を{verb}</ModalHeader>
          <ModalBody>
            {removing ? <div className="hd-port-info">
              <ConnectorIcon name={name} /><strong>{name}</strong>
            </div> : <>
              <Input label="端子名" name="name" autoFocus isRequired placeholder="例：HDMI" maxLength={100}
                value={name} onValueChange={setName} isDisabled={pending}
                isInvalid={!!duplicate || (!!name && !name.trim())}
                errorMessage={duplicate ? `「${duplicate.name}」は登録済みです。` : '端子名を入力してください。'} />
              <Textarea label="説明" name="description" placeholder="識別の手がかりや補足" maxLength={500}
                value={description} onValueChange={setDescription} isDisabled={pending} />
            </>}
            {port && <span className="hd-caption">登録日　{new Date(port.created_at).toLocaleDateString('ja-JP')}</span>}
            {(removing || renamed) && <p className="text-sm">
              {removing ? 'この端子を共通候補から削除しますか？' : '共通候補の名前を変更します。'}
              既存の備品に保存した端子名は変わりません。
            </p>}
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          </ModalBody>
          <ModalFooter>
            <Button type="button" variant="flat" isDisabled={pending} onPress={onClose}>キャンセル</Button>
            <Button color={removing ? 'danger' : 'primary'} type="submit" isLoading={pending}
              isDisabled={!removing && !!invalid}>{removing ? '削除する' : port ? '保存' : '登録'}</Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  )
}
