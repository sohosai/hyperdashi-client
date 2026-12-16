import { Link } from 'react-router-dom'
import { Archive, ArchiveX, ArrowUpRight, CalendarDays, ChevronRight, CircleCheck, HandHelping, MapPin, Package, Plus, ScanLine, ArrowLeftRight } from 'lucide-react'
import { useContainers, useItems, useLoans } from '@/hooks'
import { useWorkspace } from '@/components/layout/Layout'
import { ItemStatus, LoanStatus } from '@/components/ui/StatusBadge'
import { monthBounds } from '@/utils/loanParams'
import './dashboard.css'

function SectionLink({ to }: { to: string }) {
  return <Link to={to}>すべて見る<ChevronRight size={15} /></Link>
}

function FetchState({ query }: { query: { isError: boolean; refetch: () => void } }) {
  return query.isError ? (
    <div className="hd-empty" role="alert">データを取得できませんでした
      <button className="hd-btn" onClick={() => query.refetch()}>再試行</button>
    </div>
  ) : <div className="hd-empty" role="status">読み込み中…</div>
}

export function Dashboard() {
  const { openScanner } = useWorkspace()
  const now = new Date()
  const items = useItems({ per_page: 5, sort_by: 'updated_at', sort_order: 'desc' })
  const available = useItems({ per_page: 1, status: 'available' })
  const active = useItems({ per_page: 1, status: 'on_loan' })
  const disposed = useItems({ per_page: 1, status: 'disposed' })
  const monthly = useLoans({ per_page: 1, ...monthBounds(now) })
  const recent = useLoans({ per_page: 5, sort_by: 'loan_date', sort_order: 'desc' })
  const boxes = useContainers({ page: 1, per_page: 5, sort_by: 'item_count', sort_order: 'desc' })
  const stats = [
    { label: '総備品数', query: items, icon: Package, to: '/items', tone: 'total' },
    { label: '利用可能', query: available, icon: CircleCheck, to: '/items?status=available', tone: 'available' },
    { label: '貸出中', query: active, icon: HandHelping, to: '/items?status=on_loan', tone: 'loaned' },
    { label: '廃棄済み', query: disposed, icon: ArchiveX, to: '/items?status=disposed', tone: 'disposed' },
  ]
  return (
    <div className="dashboard">
      <div className="hd-title">
        <h1>ダッシュボード</h1>
        <time><CalendarDays size={16} />{now.toLocaleDateString('ja-JP', { dateStyle: 'full' })}</time>
      </div>
      {stats.some(({ query }) => query.isError) && (
        <p role="alert" className="mb-3 text-danger">集計の取得に失敗しました。取得できない項目には「—」を表示しています。</p>
      )}
      <section aria-label="備品の状況" className="dash-metrics">
        {stats.map(({ label, query, icon: Icon, to, tone }) => (
          <Link key={label} className="hd-panel dash-metric" to={to}>
            <div className={`dash-symbol hd-${tone}`}><Icon size={21} /></div>
            <div>
              <p>{label}</p>
              <strong>{query.isError ? '—' : query.data?.total.toLocaleString('ja-JP') ?? '…'}</strong><small>点</small>
            </div>
            <ArrowUpRight size={16} />
          </Link>
        ))}
      </section>
      <div className="dash-grid">
        <div className="dash-stack">
          <section className="hd-panel">
            <div className="hd-section"><h2>最近更新した備品</h2><SectionLink to="/items?sort_by=updated_at" /></div>
            {items.isError || !items.data ? <FetchState query={items} /> : items.data.data.length ? (
              <div className="dash-rows">
                <div className="dash-row dash-labels" aria-hidden="true"><span>備品名 / ラベルID</span><span>保管場所</span><span>状態</span></div>
                {items.data.data.map(item => (
                  <Link className="dash-row" to={`/items/${item.id}`} key={item.id}>
                    <div className="dash-name">
                      <span className="dash-symbol"><Package size={19} /></span>
                      <div><strong>{item.name}</strong><small>{item.label_id}</small></div>
                    </div>
                    <span className="dash-meta"><MapPin size={14} />{item.storage_location || '未設定'}</span>
                    <ItemStatus item={item} />
                    <ChevronRight size={16} />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="hd-empty"><Package size={30} />登録済みの備品はありません
                <Link className="hd-btn" to="/items/new"><Plus size={16} />備品登録</Link>
              </div>
            )}
          </section>
          <section className="hd-panel">
            <div className="hd-section">
              <div className="flex items-center gap-3"><h2>最近の貸出</h2>
                <Link className="dash-month" to="/loans?period=month">今月 {monthly.isError ? '—' : monthly.data?.total ?? '…'} 件</Link>
              </div>
              <SectionLink to="/loans" />
            </div>
            {recent.isError || !recent.data ? <FetchState query={recent} /> : recent.data.data.length ? (
              <div className="dash-rows">
                {recent.data.data.map(loan => (
                  <Link className="dash-row" key={loan.id} to={`/items/${loan.item_id}`}>
                    <div className="dash-name">
                      <span className="dash-symbol"><ArrowLeftRight size={18} /></span>
                      <div><strong>{loan.item_name}</strong><small>{loan.student_name}</small></div>
                    </div>
                    <time className="dash-meta">{new Date(loan.loan_date).toLocaleDateString('ja-JP')}</time>
                    <LoanStatus returned={!!loan.return_date} />
                    <ChevronRight size={16} />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="hd-empty"><ArrowLeftRight size={27} />最近の貸出はありません
                <Link className="hd-btn" to="/loans/new"><Plus size={15} />貸出登録</Link>
              </div>
            )}
          </section>
        </div>
        <div className="dash-stack">
          <section className="dash-scan">
            <img src="/scan-package.svg" alt="" />
            <h2>ラベルで探す</h2>
            <p>QRコード・バーコード<br />またはラベルIDで検索</p>
            <button onClick={openScanner} className="hd-btn"><ScanLine size={18} />読み取りを開く</button>
          </section>
          <section className="hd-panel dash-boxes">
            <div className="hd-section"><h2>コンテナ</h2><SectionLink to="/containers" /></div>
            {boxes.isError || !boxes.data ? <FetchState query={boxes} /> : boxes.data.containers.length ? (
              boxes.data.containers.map(box => (
                <Link className="dash-box" key={box.id} to={'/containers/' + encodeURIComponent(box.id)}>
                  <span className="dash-symbol"><Archive size={18} /></span>
                  <div><strong>{box.name}</strong><small>{box.location || '場所未設定'}</small></div>
                  <span>{box.item_count} 点</span><ChevronRight size={15} />
                </Link>
              ))
            ) : <p className="hd-empty">コンテナはありません</p>}
            <Link className="dash-create" to="/containers/new"><Plus size={16} />コンテナを作成</Link>
          </section>
        </div>
      </div>
    </div>
  )
}