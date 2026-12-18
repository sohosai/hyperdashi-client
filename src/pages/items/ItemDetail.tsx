import { ItemLoanHistory } from './components/ItemLoanHistory'
import { useWorkspace } from '@/components/layout/Layout'
import { useListOrigin } from '@/hooks/useListOrigin'
import { ItemStatus } from '@/components/ui/StatusBadge'
import { InventoryImage } from '@/components/ui/InventoryImage'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { Button, Card, CardBody, CardHeader, Spinner, Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, useDisclosure, Tabs, Tab } from '@heroui/react'
import { ArrowLeft, Edit, Trash2, ArrowLeftRight, MapPin, Archive, Undo, QrCode, BarChart3 } from 'lucide-react'
import { useReturnItem, useActiveLoan, useItem, useDeleteItem, useContainer, useDisposeItem, useUndisposeItem } from '@/hooks'
import { CableVisualization } from '@/components/ui/CableVisualization'
import { ConnectionVisualization } from '@/components/ui/ConnectionVisualization'
import { QRCodeDisplay } from '@/components/ui/QRCodeDisplay'
import { BarcodeDisplay } from '@/components/ui/BarcodeDisplay'

export function ItemDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const itemId = id || ''

  const { data: item, isLoading, error } = useItem(itemId)
  const { confirm } = useWorkspace()
  const origin = useListOrigin('/items')
  const loan = useActiveLoan(item?.is_on_loan ? itemId : '')
  const returnItem = useReturnItem()
  const deleteItemMutation = useDeleteItem()
  const disposeItemMutation = useDisposeItem()
  const undisposeItemMutation = useUndisposeItem()
  const { isOpen, onOpen, onOpenChange } = useDisclosure()

  // Fetch container information if item is stored in a container
  const { data: container, isLoading: isContainerLoading } = useContainer(
    item?.storage_type === 'container' && item.container_id ? item.container_id : ''
  )

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <Spinner label="データを読み込み中..." />
      </div>
    )
  }

  if (error) {
    return (
      <div>
        <Button
          variant="light"
          startContent={<ArrowLeft size={20} />}
          className="mb-4"
          onPress={() => navigate(origin)}
        >
          一覧に戻る
        </Button>
        <Card>
          <CardBody>
            <p className="text-center text-danger">
              エラーが発生しました: {(error as any)?.message || '不明なエラー'}
            </p>
          </CardBody>
        </Card>
      </div>
    )
  }

  if (!item) {
    return (
      <div>
        <Button
          variant="light"
          startContent={<ArrowLeft size={20} />}
          className="mb-4"
          onPress={() => navigate(origin)}
        >
          一覧に戻る
        </Button>
        <Card>
          <CardBody>
            <p className="text-center text-default-500">備品が見つかりません</p>
          </CardBody>
        </Card>
      </div>
    )
  }

  return (
    <div className="hd-detail">
      <Link className="hd-link mb-3" to={origin}><ArrowLeft size={16} />一覧に戻る</Link>
      <div className="hd-title">
        <div className="min-w-0 flex-wrap">
          <h1>{item.name}</h1>
          <ItemStatus item={item} />
        </div>
        <div className="flex flex-wrap gap-2">
          {item.is_on_loan ? (
            <Button size="sm" color="primary" title="返却" startContent={<Undo size={16} />}
              isLoading={returnItem.isPending}
              onPress={() => confirm({
                action: '返却',
                subject: `「${item.name}」（${loan.data?.student_name || item.label_id}）`,
                onConfirm: () => returnItem.mutate(loan.data ? { id: loan.data.id } : { itemId }),
              })}>返却</Button>
          ) : !item.is_disposed && (
            <Link to={'/loans/new?item_id=' + itemId} state={{ list: origin }} className="hd-btn hd-primary">
              <ArrowLeftRight size={16} />貸出
            </Link>
          )}
          <Button
            as={Link}
            to={`/items/${id}/edit`} state={{ list: origin }}
            color="primary"
            variant="flat"
            startContent={<Edit size={16} />}
            size="sm"
            className="text-xs sm:text-sm"
          >
            編集
          </Button>
          {!item.is_disposed ? (
            <Button
              color="warning"
              variant="flat"
              startContent={<Trash2 size={16} />}
              onPress={() => confirm({
                action: '廃棄', subject: `「${item.name}」（${item.label_id}）`,
                onConfirm: () => disposeItemMutation.mutate(itemId),
              })}
              isDisabled={item.is_on_loan}
              isLoading={disposeItemMutation.isPending}
              size="sm"
              className="text-xs sm:text-sm"
            >
              廃棄
            </Button>
          ) : (
            <Button
              color="success"
              variant="flat"
              startContent={<ArrowLeft size={16} />}
              onPress={() => undisposeItemMutation.mutate(itemId)}
              isLoading={undisposeItemMutation.isPending}
              size="sm"
              className="text-xs sm:text-sm"
            >
              廃棄解除
            </Button>
          )}
        </div>
      </div>

      <div className="hd-storage">
        <code>{item.label_id}</code>
        <span><MapPin size={16} />{container?.location || item.storage_location || '保管場所未設定'}</span>
        {item.storage_type === 'container' && (isContainerLoading
          ? <span>コンテナ情報を読み込み中…</span>
          : container ? <Link to={'/containers/' + encodeURIComponent(container.id)}>
            <Archive size={16} />{container.name}（{container.id}）
          </Link> : <span>コンテナ情報を取得できません</span>)}
      </div>
      {returnItem.error && <p role="alert" className="text-danger mb-3">返却に失敗しました。{returnItem.error.message}</p>}
      {loan.data && item.is_on_loan && <div className="hd-loan-note">
        <strong>{loan.data.student_name}</strong>
        <span>{loan.data.student_number}</span>
        <span>貸出日 {new Date(loan.data.loan_date).toLocaleDateString('ja-JP')}</span>
      </div>}
      {(disposeItemMutation.error || undisposeItemMutation.error) && (
        <p role="alert" className="mb-3 text-danger">備品の状態を変更できませんでした。</p>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <h2>基本情報</h2>
            </CardHeader>
            <CardBody>
              <dl className="grid grid-cols-2 gap-4">
                <div>
                  <dt className="text-sm text-default-500">型番</dt>
                  <dd className="font-medium">{item.model_number || '-'}</dd>
                </div>
                <div>
                  <dt className="text-sm text-default-500">購入年</dt>
                  <dd className="font-medium">{item.purchase_year || '-'}</dd>
                </div>
                <div>
                  <dt className="text-sm text-default-500">購入金額</dt>
                  <dd className="font-medium">
                    {item.purchase_amount != null ? `¥${item.purchase_amount.toLocaleString()}` : '-'}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-default-500">耐用年数</dt>
                  <dd className="font-medium">{item.durability_years ? `${item.durability_years}年` : '-'}</dd>
                </div>
                <div>
                  <dt className="text-sm text-default-500">減価償却対象</dt>
                  <dd className="font-medium">{item.is_depreciation_target ? 'はい' : 'いいえ'}</dd>
                </div>
                <div>
                  <dt className="text-sm text-default-500">QRコードタイプ</dt>
                  <dd className="font-medium">
                    {item.qr_code_type === 'qr' ? 'QRコード' :
                      item.qr_code_type === 'barcode' ? 'バーコード' : 'なし'}
                  </dd>
                </div>
              </dl>

              {item.remarks && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold mb-2">備考</h3>
                  <p className="whitespace-pre-wrap bg-content2 p-3 rounded-lg">{item.remarks}</p>
                </div>
              )}
            </CardBody>
          </Card>

          {(item.connection_names?.length || item.cable_color_pattern?.length) ? (
            <Card>
              <CardHeader>
                <h2 className="text-lg sm:text-xl font-semibold">接続・配線情報</h2>
              </CardHeader>
              <CardBody>
                <dl className="space-y-4">
                  {item.connection_names?.length ? (
                    <div>
                      <dt className="text-sm text-default-500 mb-2">接続端子</dt>
                      <dd>
                        <ConnectionVisualization
                          connections={item.connection_names}
                          size="md"
                        />
                      </dd>
                    </div>
                  ) : null}

                  {item.cable_color_pattern?.length ? (
                    <div>
                      <dt className="text-sm text-default-500 mb-2">ケーブル色パターン</dt>
                      <dd className="space-y-2">
                        <CableVisualization
                          colorNames={item.cable_color_pattern}
                          size="lg"
                          showLabels={false}
                        />
                        <div className="text-xs text-default-500">
                          端子側から順に: {item.cable_color_pattern?.map((name, index) => (
                            <span key={index}>
                              {index + 1}.{name}
                              {index < (item.cable_color_pattern?.length || 0) - 1 ? ', ' : ''}
                            </span>
                          ))}
                        </div>
                      </dd>
                    </div>
                  ) : null}

                </dl>
              </CardBody>
            </Card>
          ) : null}
          <ItemLoanHistory id={itemId} />
        </div>

        <div className="space-y-4">
          {item.image_url && (
            <Card>
              <CardBody>
                <InventoryImage
                  src={item.image_url}
                  alt={item.name}
                  className="w-full h-auto rounded-lg"
                />
              </CardBody>
            </Card>
          )}

          {/* QR/バーコード表示 */}
          {item.qr_code_type && item.qr_code_type !== 'none' && (
            <Card>
              <CardHeader>
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  {item.qr_code_type === 'qr' ? <QrCode size={20} /> : <BarChart3 size={20} />}
                  {item.qr_code_type === 'qr' ? 'QRコード' : 'バーコード'}
                </h2>
              </CardHeader>
              <CardBody className="p-4">
                <Tabs aria-label="コード表示タイプ" defaultSelectedKey={item.qr_code_type}>
                  <Tab key="qr" title="QRコード">
                    <QRCodeDisplay
                      showCard={false}
                      value={item.label_id}
                      size={200}
                      title={`${item.name} (${item.label_id})`}
                    />
                  </Tab>
                  <Tab key="barcode" title="バーコード">
                    <BarcodeDisplay
                      showCard={false}
                      value={item.label_id}
                      format="CODE128"
                      title={`${item.name} (${item.label_id})`}
                    />
                  </Tab>
                </Tabs>
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">詳細情報</h2>
            </CardHeader>
            <CardBody>
              <dl className="space-y-2">
                <div>
                  <dt className="text-sm text-default-500">登録日時</dt>
                  <dd className="font-medium">
                    {new Date(item.created_at).toLocaleString('ja-JP')}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-default-500">更新日時</dt>
                  <dd className="font-medium">
                    {new Date(item.updated_at).toLocaleString('ja-JP')}
                  </dd>
                </div>
              </dl>
            </CardBody>
          </Card>
          <Button
            color="danger"
            isDisabled={item.is_on_loan}
            variant="flat"
            startContent={<Trash2 size={16} />}
            onPress={() => { deleteItemMutation.reset(); onOpen() }}
            size="sm"
            className="text-xs sm:text-sm"
          >
            削除
          </Button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="flex flex-col gap-1">
                備品の削除確認
              </ModalHeader>
              <ModalBody>
                <p>
                  「<strong>{item?.name}</strong>」を削除しますか？
                </p>
                <p className="text-sm text-default-500">
                  この操作は取り消すことができません。
                </p>
                {deleteItemMutation.error && (
                  <p role="alert" className="text-danger">削除できませんでした。{deleteItemMutation.error.message}</p>
                )}
              </ModalBody>
              <ModalFooter>
                <Button variant="light" onPress={onClose}>
                  キャンセル
                </Button>
                <Button
                  color="danger"
                  onPress={async () => {
                    try {
                      await deleteItemMutation.mutateAsync(itemId)
                      onClose()
                      navigate(origin)
                    } catch (error) {
                      console.error('Delete error:', error)
                    }
                  }}
                  isLoading={deleteItemMutation.isPending}
                >
                  削除する
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </div>
  )
}