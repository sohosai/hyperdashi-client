import { useListOrigin } from '@/hooks/useListOrigin'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { InventoryImage } from '@/components/ui/InventoryImage'
import { ItemStatus } from '@/components/ui/StatusBadge'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useState } from 'react'
import { format } from 'date-fns'
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  Textarea,
  Spinner,
} from '@heroui/react'
import { ArrowLeft, Save, ChevronRight, Search, Package } from 'lucide-react'
import { useItem, useItems, useCreateLoan } from '@/hooks'

type LoanFormData = {
  student_number: string
  student_name: string
  organization?: string
  loan_date: string
  remarks?: string
}

function LoanPicker({ onChoose }: { onChoose: (id: string) => void }) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const keyword = useDebouncedValue(search.trim())
  const { data, isLoading, error, refetch } = useItems({
    search: keyword, status: 'available', page, per_page: 8, sort_by: 'updated_at', sort_order: 'desc',
  })
  return (
    <section className="hd-panel hd-picker">
      <h2>貸し出す備品を選択</h2>
      <Input autoFocus aria-label="貸出備品を検索" placeholder="備品名・ラベルID・型番で検索"
        startContent={<Search size={18} />} value={search} isClearable
        onValueChange={value => { setPage(1); setSearch(value) }} />
      {isLoading || keyword !== search.trim() ? <div className="hd-empty">検索中…</div>
        : error ? <div className="hd-empty" role="alert">備品を取得できませんでした
          <button className="hd-btn" onClick={() => refetch()}>再試行</button></div>
        : !data?.data.length ? <p className="hd-empty">該当する貸出可能な備品はありません</p>
        : data.data.map(item => (
          <button className="hd-result" data-loan-item key={item.id} onClick={() => onChoose(item.id)}>
            <Package size={20} />
            <span className="min-w-0 flex-1 text-left"><strong>{item.name}</strong>
              <small>{[item.label_id, item.model_number, item.storage_location].filter(Boolean).join(' · ')}</small>
            </span>
            <ItemStatus item={item} /><ChevronRight size={16} />
          </button>
        ))}
      {!!data && data.total_pages > 1 && <div className="flex items-center justify-center gap-4 mt-3">
        <button className="hd-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>前へ</button>
        {page} / {data.total_pages}
        <button className="hd-btn" disabled={page === data.total_pages} onClick={() => setPage(page + 1)}>次へ</button>
      </div>}
    </section>
  )
}

export function LoanForm() {
  const navigate = useNavigate()
  const location = useLocation()
  const origin = useListOrigin('/loans')
  const changeItem = (id?: string) => {
    setSubmitError(null)
    navigate(id ? '/loans/new?item_id=' + id : '/loans/new', { replace: true, state: location.state })
    window.scrollTo({ top: 0 })
  }

  const [submitError, setSubmitError] = useState<string | null>(null)
  
  // Get item_id from URL query parameter
  const searchParams = new URLSearchParams(location.search)
  const itemId = searchParams.get('item_id')
  
  // Fetch specific item data if item_id is provided
  const { data: selectedItem, isLoading, error: itemError } = useItem(itemId || '')
  
  // Create loan mutation
  const createLoanMutation = useCreateLoan()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoanFormData>({
    defaultValues: {
      student_number: '',
      student_name: '',
      organization: '',
      loan_date: format(new Date(), 'yyyy-MM-dd'),
      remarks: '',
    },
  })

  const heading = (
    <div className="hd-form-title">
      <Link to={origin} className="hd-link"><ArrowLeft size={16} />一覧に戻る</Link>
      <h1>新規貸出登録</h1>
    </div>
  )
  if (isLoading) return <div className="hd-empty"><Spinner label="備品情報を読み込み中..." /></div>
  if (!itemId || itemError || !selectedItem || selectedItem.is_on_loan || selectedItem.is_disposed) {
    const reason = itemError || !selectedItem ? '備品情報を取得できませんでした。'
      : selectedItem.is_on_loan ? 'この備品は貸出中です。' : 'この備品は廃棄済みです。'
    return (
      <div className="hd-form">
        {heading}
        {itemId && <p role="alert" className="mb-4 text-danger">{reason}</p>}
        <LoanPicker onChoose={changeItem} />
      </div>
    )
  }

  const onSubmit = async (data: LoanFormData) => {
    try {
      setSubmitError(null)
      
      if (!data.student_number?.trim()) {
        setSubmitError('学籍番号は必須です。')
        return
      }
      
      if (!data.student_name?.trim()) {
        setSubmitError('氏名は必須です。')
        return
      }
      
      if (!data.loan_date) {
        setSubmitError('貸出日は必須です。')
        return
      }
      
      // Clean and prepare data for API
      const loanData = {
        item_id: selectedItem.id,
        student_number: data.student_number.trim(),
        student_name: data.student_name.trim(),
        organization: data.organization?.trim() || undefined,
        loan_date: data.loan_date === format(new Date(), 'yyyy-MM-dd')
          ? new Date().toISOString() : new Date(`${data.loan_date}T00:00:00`).toISOString(),
        remarks: data.remarks?.trim() || undefined,
      }
      
      await createLoanMutation.mutateAsync(loanData)
      navigate(origin, { replace: true })
    } catch (error) {
      setSubmitError((error as Error).message || '貸出登録に失敗しました。')
    }
  }

  return (
    <div className="hd-form">
      {heading}
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="hd-panel hd-loan-choice">
          {selectedItem.image_url
            ? <InventoryImage src={selectedItem.image_url} alt={selectedItem.name} className="w-14 h-14 object-cover rounded-lg" thumbnail />
            : <span className="dash-symbol"><Package size={20} /></span>}
          <div className="min-w-0 flex-1 break-words">
            <h2>{selectedItem.name}</h2>
            <p className="hd-caption">{[selectedItem.label_id, selectedItem.model_number, selectedItem.storage_location].filter(Boolean).join(' · ')}</p>
          </div>
          <button type="button" className="hd-btn" disabled={createLoanMutation.isPending} onClick={() => changeItem()}>変更</button>
        </div>
        <Card>
          <CardHeader><h2>貸出情報</h2></CardHeader>
          <CardBody>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                {...register('loan_date', { required: '貸出日は必須です' })}
                type="date"
                label="貸出日"
                errorMessage={errors.loan_date?.message}
                isInvalid={!!errors.loan_date}
                isRequired
              />

              <Input
                {...register('student_number', { required: '学籍番号は必須です' })}
                label="学籍番号"
                placeholder="例: 2023001"
                errorMessage={errors.student_number?.message}
                isInvalid={!!errors.student_number}
                isRequired
              />

              <Input
                {...register('student_name', { required: '氏名は必須です' })}
                label="氏名"
                placeholder="例: 山田太郎"
                errorMessage={errors.student_name?.message}
                isInvalid={!!errors.student_name}
                isRequired
              />

              <Input
                {...register('organization')}
                label="所属"
                placeholder="例: 情報工学科"
                className="min-w-0"
              />
            </div>

            <div className="mt-4">
              <Textarea
                {...register('remarks')}
                label="備考"
                placeholder="貸出に関する追加情報を入力してください"
                rows={4}
              />
            </div>
          </CardBody>
        </Card>

        {submitError && (
          <Card className="mt-4">
            <CardBody>
              <p role="alert" className="text-danger">
                {submitError}
              </p>
            </CardBody>
          </Card>
        )}

        <div className="hd-form-actions">
          <Button
            as={Link}
            to={origin}
            variant="flat"
            isDisabled={createLoanMutation.isPending}
            size="sm"
            className="text-xs sm:text-sm order-2 sm:order-1"
          >
            キャンセル
          </Button>
          <Button
            type="submit"
            color="primary"
            startContent={<Save size={16} />}
            isLoading={createLoanMutation.isPending}
            size="sm"
            className="text-xs sm:text-sm order-1 sm:order-2"
          >
            登録
          </Button>
        </div>
      </form>
    </div>
  )
}
