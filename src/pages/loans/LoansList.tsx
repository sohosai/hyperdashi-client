import { useWorkspace } from '@/components/layout/Layout'
import { LoanStatus } from '@/components/ui/StatusBadge'
import { ListHeading, StatusFilter } from '@/components/ui/ListControls'
import { readLoanQuery } from '@/utils/loanParams'
import { MobileSort } from '@/components/ui/MobileSort'
import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  Button,
  Input,
  Pagination,
  Spinner,
  Card,
  CardBody,
  SortDescriptor,
} from '@heroui/react'
import { Search, CalendarDays, RotateCcw } from 'lucide-react'
import { Loan } from '@/types'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useLoans, useReturnItem } from '@/hooks'
import { format } from 'date-fns'
import { ja } from 'date-fns/locale'

export function LoansList() {
  const mobile = useMediaQuery('(max-width: 767px)')
  const { confirm } = useWorkspace()
  const [params, setParams] = useSearchParams()
  const query = readLoanQuery(params)
  const { page = 1, search = '' } = query
  const sortDescriptor: SortDescriptor = {
    column: query.sort_by ?? 'loan_date', direction: query.sort_order === 'asc' ? 'ascending' : 'descending',
  }
  const change = (values: Record<string, string | undefined>, replace = false) => {
    const next = new URLSearchParams(params)
    next.delete('page')
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace })
  }
  const setPage = (page: number) => {
    change({ page: page > 1 ? String(page) : undefined })
    window.scrollTo({ top: 0 })
  }
  const sort = (descriptor: SortDescriptor) => change({
    sort_by: String(descriptor.column), sort_order: descriptor.direction === 'ascending' ? 'asc' : 'desc',
  })
  const returnItemMutation = useReturnItem()
  const { data, isLoading, error, refetch } = useLoans(query)

  const loans = data?.data ?? []
  const totalPages = data?.total_pages || 1
  const returning = returnItemMutation.isPending ? returnItemMutation.variables : undefined
  useEffect(() => {
    if (data && page > totalPages) {
      const next = new URLSearchParams(params)
      next.set('page', String(totalPages))
      setParams(next, { replace: true })
    }
  }, [page, totalPages, data, params, setParams])

  const columns = [
    { key: 'loan_date', label: '貸出日', sortable: true },
    { key: 'item_name', label: '備品名', sortable: true },
    { key: 'student_name', label: '借用者', sortable: true },
    { key: 'organization', label: '所属', sortable: true },
    { key: 'return_date', label: '返却日', sortable: true },
    { key: 'status', label: 'ステータス', sortable: false },
    { key: 'actions', label: '操作', sortable: false },
  ]

  const renderCell = (loan: Loan, columnKey: React.Key) => {
    switch (columnKey) {
      case 'loan_date':
        return format(new Date(loan.loan_date), 'yyyy/MM/dd', { locale: ja })
      case 'item_name':
        return (
          <Link to={`/items/${loan.item_id}`} state={{ list: '/loans?' + params }} className="block font-semibold hover:underline" >
            {loan.item_name || loan.item?.name || loan.item_id}
            <span className="block text-xs text-default-500">{loan.item_label_id}</span>
          </Link>
        )
      case 'student':
      case 'student_name':
        return (
          <div>
            <p className="font-medium">{loan.student_name}</p>
            <p className="text-sm text-default-600">{loan.student_number}</p>
          </div>
        )
      case 'organization':
        return loan.organization || '-'
      case 'return_date':
        return loan.return_date ? format(new Date(loan.return_date), 'yyyy/MM/dd', { locale: ja }) : '-'
      case 'status':
        return <LoanStatus returned={!!loan.return_date} />
      case 'actions':
        return (
          <div className="flex gap-2">
            {!loan.return_date && (
              <Button
                size="sm"
                color="primary"
                variant="flat"
                startContent={<RotateCcw size={16} />}
                onPress={() => confirm({
                  action: '返却', subject: `「${loan.item_name}」（${loan.student_name}）`,
                  onConfirm: () => returnItemMutation.mutate({ id: loan.id }),
                })}
                isDisabled={returnItemMutation.isPending}
                isLoading={returning && 'id' in returning && returning.id === loan.id}
                className="text-xs sm:text-sm"
              >
                返却
              </Button>
            )}
          </div>
        )
      default:
        return '-'
    }
  }

  const pagination = totalPages > 1 && (
    <div className="flex justify-center py-3">
      <Pagination aria-label="貸出記録のページ" isCompact showControls color="primary"
        page={page} total={totalPages} onChange={setPage} />
    </div>
  )

  return (
    <div className="hd-list">
      <ListHeading title="貸出管理" count={data?.total} to="/loans/new" action="貸出登録" />
      <div className="hd-toolbar">
        <StatusFilter<'active' | 'returned'>
          options={{ active: '貸出中', returned: '返却済み' }}
          value={query.active_only == null ? undefined : query.active_only ? 'active' : 'returned'}
          onChange={status => change({ status })}
        />
        <div className="hd-tools">
          <Input aria-label="貸出記録の検索" isClearable placeholder="備品名・借用者・学籍番号で検索"
            startContent={<Search size={17} />} value={search}
            onClear={() => change({ search: undefined }, true)}
            onValueChange={value => change({ search: value }, true)} />
          <button className="hd-btn" aria-pressed={!!query.loaned_from}
            onClick={() => change({ period: query.loaned_from ? undefined : 'month' })}>
            <CalendarDays size={16} />今月
          </button>
        </div>
      </div>
      {error && <div role="alert" className="hd-panel hd-empty">貸出記録を取得できませんでした。
        <button className="hd-btn" onClick={() => refetch()}>再試行</button>
      </div>}
      {returnItemMutation.error && (
        <p role="alert" className="text-danger mb-3">返却に失敗しました。{returnItemMutation.error.message}</p>
      )}
      {!error && (mobile ? (
        <div className="space-y-3">
          <MobileSort columns={columns} value={sortDescriptor}
            onChange={sort} />
          {isLoading ? <Spinner label="読み込み中..." /> : !loans.length && <p>貸出記録がありません</p>}
          {loans.map(loan => (
            <Card key={loan.id}>
              <CardBody className="gap-2 break-words">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold min-w-0">{renderCell(loan, 'item_name')}</div>
                  {renderCell(loan, 'status')}
                </div>
                <div className="flex justify-between items-center gap-2">
                  <div className="min-w-0 text-sm">
                    {renderCell(loan, 'student_name')}
                    {loan.organization && <p>{loan.organization}</p>}
                  </div>
                  {renderCell(loan, 'actions')}
                </div>
                <p className="text-xs text-default-600">貸出日 {renderCell(loan, 'loan_date')}
                  {loan.return_date && <>　返却日 {renderCell(loan, 'return_date')}</>}
                </p>
              </CardBody>
            </Card>
          ))}
          {pagination}
        </div>
      ) : (
        <Table
          className="hd-grid"
          aria-label="貸出管理"
          sortDescriptor={sortDescriptor}
          onSortChange={sort}
          bottomContent={pagination}
        >
          <TableHeader columns={columns}>
            {(column) => (
              <TableColumn
                key={column.key}
                align={column.key === 'actions' ? 'center' : 'start'}
                allowsSorting={column.sortable}
                className="text-xs sm:text-sm"
              >
                {column.label}
              </TableColumn>
            )}
          </TableHeader>
          <TableBody
            items={loans}
            isLoading={isLoading}
            loadingContent={<Spinner label="読み込み中..." />}
            emptyContent="貸出記録がありません"
          >
            {(loan) => (
              <TableRow key={loan.id}>
                {(columnKey) => (
                  <TableCell className="text-xs sm:text-sm">{renderCell(loan, columnKey)}</TableCell>
                )}
              </TableRow>
            )}
          </TableBody>
        </Table>
      ))}
    </div>
  )
}