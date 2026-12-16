import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useContainer, useItems } from '@/hooks'
import {
  Card,
  CardBody,
  CardHeader,
  Button,
  Spinner,
  Pagination,
} from '@heroui/react'
import { ArrowLeft, Edit, Archive } from 'lucide-react'
import { useListOrigin } from '@/hooks/useListOrigin'
import { ItemStatus } from '@/components/ui/StatusBadge'
import { InventoryImage } from '@/components/ui/InventoryImage'

export function ContainerDetail() {
  const origin = useListOrigin('/containers')
  const { id } = useParams<{ id: string }>()
  const { data: container, isLoading, error } = useContainer(id || '')
  const [page, setPage] = useState(1)
  const { data: itemsData, isLoading: loadingItems, error: itemsError } = useItems({ container_id: id, page })
  const items = itemsData?.data || []

  if (isLoading) {
    return <Spinner label="読み込み中..." />
  }

  if (error) {
    return <div>コンテナの読み込みに失敗しました: {error.message}</div>
  }

  if (!container) {
    return <div>コンテナが見つかりません</div>
  }

  return (
    <div className="hd-detail hd-box-detail">
      <div className="flex justify-between items-center mb-6">
        <Button as={Link} to={origin} variant="light" startContent={<ArrowLeft size={20} />}>
          コンテナ一覧に戻る
        </Button>
        <Button as={Link} state={{ list: origin }} to={`/containers/${encodeURIComponent(container.id)}/edit`} color="primary" startContent={<Edit size={16} />}>
          編集
        </Button>
      </div>

      <Card>
        <CardHeader>
          <h1 className="text-2xl font-bold">{container.name}</h1>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Container details */}
            <div className="space-y-4">
              <div>
                <h2 className="font-semibold text-gray-600 text-sm mb-1">ラベルID</h2>
                <p className="text-base font-mono">{container.id}</p>
              </div>
              <div>
                <h2 className="font-semibold text-gray-600 text-sm mb-1">場所</h2>
                <p className="text-base">{container.location}</p>
              </div>
              <div>
                <h2 className="font-semibold text-gray-600 text-sm mb-1">状態</h2>
                <span className={container.is_disposed ? 'hd-badge' : 'hd-badge hd-available'}>
                  {container.is_disposed ? '廃棄済み' : '使用中'}
                </span>
              </div>
              <div>
                <h2 className="font-semibold text-gray-600 text-sm mb-1">備考</h2>
                <p className="text-base">{container.description || '-'}</p>
              </div>
              <div>
                <h2 className="font-semibold text-gray-600 text-sm mb-1">作成日</h2>
                <p className="text-base">
                  {container.created_at ? (() => {
                    const date = new Date(container.created_at)
                    const yyyy = date.getFullYear()
                    const mm = String(date.getMonth() + 1).padStart(2, '0')
                    const dd = String(date.getDate()).padStart(2, '0')
                    return `${yyyy}/${mm}/${dd}`
                  })() : '-'}
                </p>
              </div>
            </div>

            {/* Container image */}
            <div className="flex flex-col">
              <h2 className="font-semibold text-gray-600 text-sm mb-3">コンテナ画像</h2>
              {container.image_url ? (
                <div className="flex-1 flex items-start">
                  <InventoryImage expandable
                    src={container.image_url}
                    alt={`コンテナ: ${container.name}`}
                    className="max-w-full max-h-80 object-contain rounded-lg border shadow-sm cursor-pointer hover:shadow-md transition-shadow"
                  />
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center bg-default-50 rounded-lg border border-dashed border-divider min-h-[200px]">
                  <div className="text-center text-gray-500">
                    <Archive className="mx-auto mb-2" size={28} />
                    <p>画像が設定されていません</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardBody>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <h2 className="text-xl font-bold">コンテナ内の備品</h2>
        </CardHeader>
        <CardBody>
          {itemsError && <p role="alert" className="text-danger">コンテナ内の備品を取得できませんでした。</p>}
          {loadingItems && <Spinner label="読み込み中..." />}
          {!loadingItems && !itemsError && items.length === 0 && <p className="hd-empty">備品はありません</p>}
          {items.map(item => (
            <Link key={item.id} className="hd-result" to={`/items/${item.id}`} state={{ list: origin }}>
              <span className="min-w-0 flex-1 text-left">
                <strong>{item.name}</strong><small>{item.label_id}</small>
              </span>
              <ItemStatus item={item} />
              <span className="hd-caption">詳細</span>
            </Link>
          ))}
          {itemsData && itemsData.total_pages > 1 && (
            <Pagination isCompact showControls className="mx-auto mt-4" page={page} total={itemsData.total_pages} onChange={setPage} />
          )}
        </CardBody>
      </Card>
    </div>
  )
}
