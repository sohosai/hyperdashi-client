import { useState } from 'react'
import { Pagination } from '@heroui/react'
import { useLoans } from '@/hooks'
import { LoanStatus } from '@/components/ui/StatusBadge'

export function ItemLoanHistory({ id }: { id: string }) {
  const [page, setPage] = useState(1)
  const { data, isLoading, error, refetch } = useLoans({
    page, per_page: 5, item_id: id, sort_by: 'loan_date', sort_order: 'desc',
  })
  return (
    <section aria-label="貸出履歴" className="hd-panel">
      <div className="hd-section">
        <h2>貸出履歴</h2>
        {data && <span className="hd-caption">{data.total}件</span>}
      </div>
      {isLoading ? <p role="status" className="hd-empty">読み込み中…</p>
        : error ? <div className="hd-empty" role="alert">貸出履歴を取得できませんでした。
          <button className="hd-btn" onClick={() => refetch()}>再試行</button></div>
        : !data?.data.length ? <p className="hd-empty">この備品の貸出履歴はありません</p>
        : data.data.map(loan => (
          <div key={loan.id} className="hd-record">
            <div>
              <strong>{loan.student_name}</strong>
              <span className="hd-caption">{[loan.student_number, loan.organization].filter(Boolean).join(' · ')}</span>
            </div>
            <div className="hd-caption">
              <p>貸出　{new Date(loan.loan_date).toLocaleDateString('ja-JP')}</p>
              {loan.return_date && <p>返却　{new Date(loan.return_date).toLocaleDateString('ja-JP')}</p>}
            </div>
            <LoanStatus returned={!!loan.return_date} />
            {loan.remarks && <p className="hd-caption whitespace-pre-wrap">{loan.remarks}</p>}
          </div>
        ))}
      {data && data.total_pages > 1 && <Pagination className="mx-auto my-4" aria-label="貸出履歴のページ"
        isCompact showControls page={page} total={data.total_pages} onChange={setPage} />}
    </section>
  )
}
