import { useState } from 'react'
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  Button,
  Card,
  CardBody,
  Spinner,
  Pagination,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Input,
  Chip,
} from '@heroui/react'
import { Plus, Edit, Trash2, Hash } from 'lucide-react'
import { useCableColors, useCreateCableColor, useUpdateCableColor, useDeleteCableColor } from '@/hooks/useCableColors'
import { CableColor } from '@/types'
import { useForm } from 'react-hook-form'

type CableColorFormData = {
  name: string
  hex_code: string
}

export function CableColorsList() {
  const [page, setPage] = useState(1)
  const [editingColor, setEditingColor] = useState<CableColor | null>(null)
  const [deletingColor, setDeletingColor] = useState<CableColor | null>(null)

  const { isOpen: isFormOpen, onOpen: onFormOpen, onOpenChange: onFormOpenChange } = useDisclosure()
  const { isOpen: isDeleteOpen, onOpen: onDeleteOpen, onOpenChange: onDeleteOpenChange } = useDisclosure()

  const { data, isLoading, error } = useCableColors({ page, per_page: 20 })
  const createMutation = useCreateCableColor()
  const updateMutation = useUpdateCableColor()
  const deleteMutation = useDeleteCableColor()

  const colors = data?.data || []
  const totalPages = data?.total_pages || 1

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { errors }
  } = useForm<CableColorFormData>({
    defaultValues: {
      name: '',
      hex_code: '#000000'
    }
  })

  const watchedHexCode = watch('hex_code')

  const openCreateForm = () => {
    createMutation.reset()
    updateMutation.reset()
    setEditingColor(null)
    reset({ name: '', hex_code: '#000000' })
    onFormOpen()
  }

  const openEditForm = (color: CableColor) => {
    createMutation.reset()
    updateMutation.reset()
    setEditingColor(color)
    reset({ name: color.name, hex_code: color.hex_code || '#000000' })
    onFormOpen()
  }

  const openDeleteConfirm = (color: CableColor) => {
    deleteMutation.reset()
    setDeletingColor(color)
    onDeleteOpen()
  }

  const onSubmit = async (data: CableColorFormData) => {
    try {
      data = { ...data, name: data.name.trim() }
      if (editingColor) {
        await updateMutation.mutateAsync({ id: editingColor.id, data })
      } else {
        await createMutation.mutateAsync(data)
        setPage(1)
      }
      onFormOpenChange()
      reset()
    } catch (error) {
      console.error('Error saving cable color:', error)
    }
  }

  const handleDelete = async () => {
    if (deletingColor) {
      try {
        await deleteMutation.mutateAsync(deletingColor.id)
        if (colors.length === 1 && page > 1) setPage(page - 1)
        onDeleteOpenChange()
        setDeletingColor(null)
      } catch (error) {
        console.error('Error deleting cable color:', error)
      }
    }
  }

  if (error) {
    return (
      <div>
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">ケーブル色管理</h1>
        </div>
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

  return (
    <div className="hd-master">
      <div className="hd-title">
        <div><h1>ケーブル色管理</h1><span className="hd-sub">{data?.total}件</span></div>
        <Button
          color="primary"
          startContent={<Plus size={20} />}
          onPress={openCreateForm}
          size="sm"
          className="text-xs sm:text-sm"
        >
          <span className="hidden sm:inline">新規</span>色登録
        </Button>
      </div>

      <Card>
        <CardBody className="p-0 overflow-x-auto">
          <Table className="hd-grid"
            aria-label="ケーブル色一覧"
            bottomContent={
              totalPages > 1 && (
                <div className="flex w-full justify-center">
                  <Pagination
                    isCompact
                    showControls
                    color="primary"
                    page={page}
                    total={totalPages}
                    onChange={setPage}
                  />
                </div>
              )
            }
          >
            <TableHeader>
              <TableColumn className="text-xs sm:text-sm">色見本</TableColumn>
              <TableColumn className="text-xs sm:text-sm">色名</TableColumn>
              <TableColumn className="text-xs sm:text-sm">カラーコード</TableColumn>
              <TableColumn className="hd-created">作成日</TableColumn>
              <TableColumn align="center" className="text-xs sm:text-sm">操作</TableColumn>
            </TableHeader>
            <TableBody
              items={colors}
              isLoading={isLoading}
              loadingContent={<Spinner label="読み込み中..." />}
              emptyContent="登録されたケーブル色がありません"
            >
              {(color) => (
                <TableRow key={color.id}>
                  <TableCell className="text-xs sm:text-sm">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-9 h-7 rounded-md border border-default-300"
                        style={{ backgroundColor: color.hex_code }}
                      />
                    </div>
                  </TableCell>
                  <TableCell className="text-xs sm:text-sm">
                    <span className="font-medium">{color.name}</span>
                  </TableCell>
                  <TableCell className="text-xs sm:text-sm">
                    <Chip variant="flat" color="default" size="sm">
                      {color.hex_code}
                    </Chip>
                  </TableCell>
                  <TableCell className="text-xs sm:text-sm">
                    <span className="text-sm text-default-500">
                      {new Date(color.created_at).toLocaleDateString('ja-JP')}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs sm:text-sm">
                    <div className="flex gap-1 justify-center">
                      <Button
                        isIconOnly
                        size="sm"
                        variant="light"
                        title="編集" aria-label={color.name + 'を編集'}
                        onPress={() => openEditForm(color)}
                      >
                        <Edit size={16} />
                      </Button>
                      <Button
                        isIconOnly
                        size="sm"
                        variant="light"
                        color="danger"
                        title="削除" aria-label={color.name + 'を削除'}
                        onPress={() => openDeleteConfirm(color)}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardBody>
      </Card>

      {/* Create/Edit Modal */}
      <Modal isOpen={isFormOpen} onOpenChange={onFormOpenChange}>
        <ModalContent>
          {(onClose) => (
            <form onSubmit={handleSubmit(onSubmit)}>
              <ModalHeader className="flex flex-col gap-1">
                {editingColor ? 'ケーブル色編集' : '新規ケーブル色登録'}
              </ModalHeader>
              <ModalBody>
                {(createMutation.error || updateMutation.error) && (
                  <p role="alert" className="text-danger">ケーブル色の保存に失敗しました。色名の重複や入力内容を確認してください。</p>
                )}
                <div className="space-y-4">
                  <Input
                    {...register('name', {
                      required: '色名は必須です',
                      validate: value => !!value.trim() || '色名は必須です',
                      maxLength: { value: 50, message: '色名は50文字以内で入力してください' }
                    })}
                    label="色名"
                    placeholder="例: 赤、青、緑"
                    errorMessage={errors.name?.message}
                    isInvalid={!!errors.name}
                    isRequired
                  />

                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div
                          className="w-10 h-10 rounded-lg border-2 border-default-300 cursor-pointer shadow-inner overflow-hidden"
                          style={{ backgroundColor: watchedHexCode }}
                          onClick={() => document.getElementById('color-picker-input')?.click()}
                        />
                        <input
                          id="color-picker-input"
                          type="color"
                          aria-label="色を選択"
                          value={/^#[0-9a-f]{6}$/i.test(watchedHexCode) ? watchedHexCode : '#000000'}
                          onChange={(e) => setValue('hex_code', e.target.value)}
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        />
                      </div>

                      <Input
                        {...register('hex_code', {
                          required: 'カラーコードは必須です',
                          pattern: {
                            value: /^#[0-9A-Fa-f]{6}$/,
                            message: 'カラーコードは#から始まる6桁の16進数で入力してください'
                          }
                        })}
                        value={watchedHexCode}
                        label="カラーコード"
                        placeholder="#000000"
                        errorMessage={errors.hex_code?.message}
                        isInvalid={!!errors.hex_code}
                        isRequired
                        startContent={<Hash size={14} className="text-default-400" />}
                        className="flex-1"
                      />
                    </div>
                  </div>
                </div>
              </ModalBody>
              <ModalFooter>
                <Button variant="light" onPress={onClose}>
                  キャンセル
                </Button>
                <Button
                  color="primary"
                  type="submit"
                  isLoading={createMutation.isPending || updateMutation.isPending}
                >
                  {editingColor ? '更新' : '登録'}
                </Button>
              </ModalFooter>
            </form>
          )}
        </ModalContent>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={isDeleteOpen} onOpenChange={onDeleteOpenChange}>
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="flex flex-col gap-1">
                ケーブル色削除確認
              </ModalHeader>
              <ModalBody>
                <p>
                  「<strong>{deletingColor?.name}</strong>」を削除しますか？
                </p>
                <div className="flex items-center gap-3 p-3 bg-content2 rounded-lg">
                  <div
                    className="w-9 h-7 rounded-md border border-default-300"
                    style={{ backgroundColor: deletingColor?.hex_code }}
                  />
                  <span className="text-sm">{deletingColor?.hex_code}</span>
                </div>
                <p className="text-sm text-default-500">
                  この操作は取り消すことができません。
                </p>
                {deleteMutation.error && <p role="alert" className="text-danger">ケーブル色の削除に失敗しました。</p>}
              </ModalBody>
              <ModalFooter>
                <Button variant="light" onPress={onClose}>
                  キャンセル
                </Button>
                <Button
                  color="danger"
                  onPress={handleDelete}
                  isLoading={deleteMutation.isPending}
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