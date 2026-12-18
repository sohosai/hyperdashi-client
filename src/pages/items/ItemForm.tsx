import { useListOrigin } from '@/hooks/useListOrigin'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useForm, Controller } from 'react-hook-form'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Button,
  Card,
  CardBody,
  Input,
  Textarea,
  Switch,
  Select,
  SelectItem,
  Autocomplete,
  AutocompleteItem,
  Spinner,
  Snippet,
} from '@heroui/react'
import { ArrowLeft, Save, Trash2, ChevronDown, Cable, Receipt, MapPin, Archive } from 'lucide-react'
import { Item, Tag } from '@/types'
import { useItem, useCreateItem, useUpdateItem, useDeleteItem, useItemSuggestions, useContainers } from '@/hooks'
import { useItemTags, useSetItemTags } from '@/hooks/useTags'
import { useLabelCheck } from '@/hooks/useLabelCheck'
import { ConnectorInput } from '@/components/ui/ConnectorInput'
import { CableColorInput } from '@/components/ui/CableColorInput'
import { ImageUpload } from '@/components/ui/ImageUpload'
import { SingleLocationInput } from '@/components/ui/SingleLocationInput'
import { TagInput } from '@/components/ui/TagInput'

type ItemFormData = Omit<Item, 'id' | 'created_at' | 'updated_at'>

export function ItemForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const origin = useListOrigin('/items')
  const [previousLocation, setPreviousLocation] = useState('')
  const isEdit = !!id
  const itemId = id || ''

  // Fetch item data for edit mode
  const { data: item, isLoading: isLoadingItem, error: itemError } = useItem(itemId)

  // Fetch tags for edit mode
  const { data: itemTags, isLoading: loadingTags, error: tagsError } = useItemTags(itemId)

  // Fetch suggestions for array fields
  const { data: locationSuggestions = [] } = useItemSuggestions('storage_location')
  const { data: itemNameSuggestions = [], isLoading: isLoadingItemNames } = useItemSuggestions('name')
  const itemNameOptions = useMemo(
    () => itemNameSuggestions.map(name => ({ name })),
    [itemNameSuggestions]
  )

  // Fetch containers for container selection
  const { data: containersData } = useContainers()
  const containers = containersData?.containers || []

  // Mutations
  const createItemMutation = useCreateItem()
  const updateItemMutation = useUpdateItem()
  const deleteItemMutation = useDeleteItem()
  const setItemTagsMutation = useSetItemTags()

  // Error state
  const [submitError, setSubmitError] = useState<string | null>(null)

  const wiring = useRef<HTMLDetailsElement>(null)
  const [connectorDraft, setConnectorDraft] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  // A tag write can fail after the item has already been created.
  const [createdItem, setCreatedItem] = useState<Item>()
  const [editedTags, setEditedTags] = useState<Tag[] | null>(null)

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ItemFormData>({
    defaultValues: {
      name: '',
      label_id: '',
      model_number: '',
      remarks: '',
      purchase_year: undefined,
      purchase_amount: undefined,
      durability_years: undefined,
      is_depreciation_target: false,
      connection_names: [],
      cable_color_pattern: [],
      storage_location: '',
      container_id: '',
      storage_type: 'location',
      qr_code_type: 'none',
      is_disposed: false,
      image_url: '',
    },
    mode: 'onChange',
  })

  // Get current form values
  const formValues = watch()
  const filteredItemNameOptions = useMemo(() => {
    const query = (formValues.name || '').trim().toLocaleLowerCase('ja-JP')
    if (!query) return itemNameOptions

    return itemNameOptions.filter(option =>
      option.name.toLocaleLowerCase('ja-JP').includes(query)
    )
  }, [formValues.name, itemNameOptions])

  const { isDuplicateId, isCheckingDuplicate, duplicateMessage } = useLabelCheck(
    formValues.label_id, createdItem?.label_id ?? item?.label_id
  )

  // Reset form with item data when editing
  useEffect(() => {
    if (isEdit && item) {
      if (import.meta.env.VITE_DEV_MODE === 'true') {
        console.log('Setting form values with item data:', item)
      }

      // Set values individually to ensure they're applied
      setValue('name', item.name || '')
      setValue('label_id', item.label_id || '')
      setValue('model_number', item.model_number || '')
      setValue('remarks', item.remarks || '')
      setValue('purchase_year', item.purchase_year)
      setValue('purchase_amount', item.purchase_amount)
      setValue('durability_years', item.durability_years)
      setValue('is_depreciation_target', !!item.is_depreciation_target)
      setValue('connection_names', item.connection_names || [])
      setValue('cable_color_pattern', item.cable_color_pattern || [])
      setValue('storage_location', item.storage_location || '')
      setValue('qr_code_type', item.qr_code_type || 'none')
      setValue('is_disposed', !!item.is_disposed)
      setValue('image_url', item.image_url || '')
      setValue('container_id', item.container_id || '')
      setValue('storage_type', item.storage_type || 'location')

      if (import.meta.env.VITE_DEV_MODE === 'true') {
        console.log('Form values set individually')
      }
    }
  }, [item, isEdit, setValue])

  const inContainer = formValues.storage_type === 'container'
  const switchStorage = (container: boolean) => {
    if (container === inContainer) return
    if (container) setPreviousLocation(formValues.storage_location || '')
    setValue('storage_type', container ? 'container' : 'location')
    setValue('container_id', '')
    setValue('storage_location', container ? '' : previousLocation)
  }

  const onSubmit = async (data: ItemFormData) => {
    try {
      setSubmitError(null)

      if (isUploading || isCheckingDuplicate || isDuplicateId || connectorDraft.trim()) return
      // Validate required fields
      if (!data.name?.trim()) {
        setSubmitError('備品名は必須です。')
        return
      }

      if (!data.label_id?.trim()) {
        setSubmitError('ラベルIDは必須です。')
        return
      }

      if (data.storage_type === 'container' && !data.container_id?.trim()) {
        setSubmitError('コンテナで保管する場合、コンテナの選択は必須です。')
        return
      }

      const payload = {
        name: data.name.trim(),
        label_id: data.label_id.trim(),
        model_number: data.model_number?.trim() || null,
        remarks: data.remarks?.trim() || null,
        purchase_year: data.purchase_year ?? null,
        purchase_amount: data.purchase_amount ?? null,
        durability_years: data.durability_years ?? null,
        is_depreciation_target: Boolean(data.is_depreciation_target),
        is_disposed: Boolean(data.is_disposed),
        qr_code_type: data.qr_code_type || 'none',
        connection_names: data.connection_names?.filter(Boolean) ?? [],
        cable_color_pattern: data.cable_color_pattern?.filter(Boolean) ?? [],
        storage_location: data.storage_location?.trim() || null,
        image_url: data.image_url?.trim() || null,
        storage_type: data.storage_type || 'location',
        container_id: data.storage_type === 'container' ? data.container_id?.trim() : null,
      }

      const targetId = itemId || createdItem?.id
      const savedItem = targetId
        ? await updateItemMutation.mutateAsync({ id: targetId, data: payload })
        : await createItemMutation.mutateAsync(payload)

      // Never replace existing tags with an empty array when loading them failed.
      if (editedTags !== null) {
        try {
          await setItemTagsMutation.mutateAsync({
            itemId: savedItem.id,
            tagIds: editedTags.map(tag => tag.id),
          })
        } catch {
          if (!isEdit) setCreatedItem(savedItem)
          setSubmitError('備品は保存されましたが、タグの保存に失敗しました。再度保存してください。')
          return
        }
      }
      navigate(origin, { replace: true })
    } catch (error) {
      setSubmitError((error as Error).message || '備品の保存に失敗しました。')
    }
  }

  const handleDelete = async () => {
    if (!itemId) return
    if (confirm(`備品「${item?.name || itemId}」を本当に削除しますか？この操作は元に戻せません。`)) {
      try {
        await deleteItemMutation.mutateAsync(itemId)
        navigate(origin, { replace: true })
      } catch (error: any) {
        console.error('Item deletion failed:', error)
        setSubmitError(error.message || '削除に失敗しました。')
      }
    }
  }

  // Loading state for edit mode
  if (isEdit && isLoadingItem) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <Spinner label="データを読み込み中..." />
      </div>
    )
  }

  // Error state for edit mode
  if (isEdit && itemError) {
    return (
      <div>
        <Button
          variant="light"
          startContent={<ArrowLeft size={20} />}
          className="mb-4"
          onPress={() => navigate(origin, { replace: true })}
        >
          一覧に戻る
        </Button>
        <Card>
          <CardBody>
            <p className="text-center text-danger">
              備品データの読み込みに失敗しました: {(itemError as any)?.message || '不明なエラー'}
            </p>
          </CardBody>
        </Card>
      </div>
    )
  }

  // Item not found for edit mode
  if (isEdit && !isLoadingItem && !item) {
    return (
      <div>
        <Button
          variant="light"
          startContent={<ArrowLeft size={20} />}
          className="mb-4"
          onPress={() => navigate(origin, { replace: true })}
        >
          一覧に戻る
        </Button>
        <Card>
          <CardBody>
            <p className="text-center text-warning">
              指定された備品が見つかりません
            </p>
          </CardBody>
        </Card>
      </div>
    )
  }

  return (
    <div className="hd-form hd-item-form">
      <div className="hd-form-title">
        <Link className="hd-link" to={origin}><ArrowLeft size={16} />一覧に戻る</Link>
        <h1>{isEdit ? '備品編集' : '備品登録'}</h1>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} onInvalidCapture={event => {
        const field = event.target as HTMLElement
        const section = field.closest('details')
        if (section) section.open = true
      }}>
        <div className="hd-form-columns">
          <section className="hd-panel hd-field-panel">
            <h2>基本情報</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Controller
                name="name"
                control={control}
                rules={{ required: '備品名は必須です' }}
                render={({ field }) => (
                  <Autocomplete
                    items={filteredItemNameOptions}
                    label="備品名"
                    placeholder="例: ノートパソコン"
                    inputValue={field.value || ''}
                    onInputChange={field.onChange}
                    onSelectionChange={(key) => {
                      if (key) field.onChange(key.toString())
                    }}
                    allowsCustomValue
                    isLoading={isLoadingItemNames}
                    errorMessage={errors.name?.message}
                    isInvalid={!!errors.name}
                    isRequired
                    description="候補から選択するか、新しい名前を入力できます"
                  >
                    {(option) => (
                      <AutocompleteItem key={option.name} textValue={option.name}>
                        {option.name}
                      </AutocompleteItem>
                    )}
                  </Autocomplete>
                )}
              />
              <Input
                {...register('label_id', { required: 'ラベルIDは必須です' })}
                label="ラベルID"
                placeholder="例: 0X12"
                errorMessage={errors.label_id?.message || duplicateMessage}
                isInvalid={!!errors.label_id || isDuplicateId}
                color={isDuplicateId && !errors.label_id ? "danger" : "default"}
                isRequired
                value={formValues.label_id || ''}
              />
              <Input
                {...register('model_number')}
                label="型番"
                placeholder="例: MacBook Pro 13inch"
                value={formValues.model_number || ''}
              />

              <Select
                label="ラベルの種類"
                placeholder="選択してください"
                disallowEmptySelection
                selectionMode="single"
                selectedKeys={formValues.qr_code_type ? new Set([formValues.qr_code_type]) : new Set()}
                onSelectionChange={(keys) => {
                  const selectedKeys = Array.from(keys)
                  const value = selectedKeys[0] as 'qr' | 'barcode' | 'none'
                  setValue('qr_code_type', value)
                }}
              >
                <SelectItem key="none">なし</SelectItem>
                <SelectItem key="qr">QRコード</SelectItem>
                <SelectItem key="barcode">バーコード</SelectItem>
              </Select>
              <div className="sm:col-span-2">
                {tagsError ? (
                  <p role="alert" className="text-danger text-sm">タグの取得に失敗しました。既存のタグはそのまま保持されます。</p>
                ) : loadingTags ? <Spinner label="タグを読み込み中..." /> : (
                  <TagInput
                    selectedTags={editedTags ?? itemTags ?? []}
                    onChange={setEditedTags}
                    placeholder="タグを追加..."
                  />
                )}
              </div>
            </div>
            <div className="mt-4">
              <Textarea
                {...register('remarks')}
                label="備考"
                placeholder="備品に関する追加情報を入力してください"
                minRows={2}
                value={formValues.remarks || ''}
              />
            </div>
          </section>

          <div className="hd-aside-fields">
            <section className="hd-panel hd-field-panel">
              <h2>保管先</h2>
              <div className="hd-segments" role="group" aria-label="保管方法">
                <button type="button" aria-pressed={!inContainer} onClick={() => switchStorage(false)}>
                  <MapPin size={16} />場所を指定
                </button>
                <button type="button" aria-pressed={inContainer} onClick={() => switchStorage(true)}>
                  <Archive size={16} />コンテナ
                </button>
              </div>
              {inContainer && (
                <Select label="コンテナ" placeholder="コンテナを選択" isRequired disallowEmptySelection
                  selectedKeys={formValues.container_id ? [formValues.container_id] : []}
                  onSelectionChange={keys => {
                    const id = String(Array.from(keys)[0] || '')
                    setValue('container_id', id)
                    setValue('storage_location', containers.find(box => box.id === id)?.location || '')
                  }}>
                  {containers.map(box => (
                    <SelectItem key={box.id} textValue={box.name}>
                      {box.name}・{box.location || '場所未設定'}
                    </SelectItem>
                  ))}
                </Select>
              )}
              <Controller
                name="storage_location"
                control={control}
                render={({ field }) => (
                  <SingleLocationInput
                    label={formValues.storage_type === 'container' ? "保管場所（自動設定）" : "保管場所"}
                    placeholder={formValues.storage_type === 'container' ? "コンテナ選択時に自動設定されます" : "例: 3D212、機材庫"}
                    value={field.value || ''}
                    onChange={field.onChange}
                    suggestions={locationSuggestions}
                    isReadOnly={formValues.storage_type === 'container'}
                    description={formValues.storage_type === 'container' ? "選択されたコンテナの場所が自動的に設定されます" : undefined}
                  />
                )}
              />
            </section>
            <section className="hd-panel hd-field-panel">
              <Controller
                name="image_url"
                control={control}
                render={({ field }) => (
                  <ImageUpload
                    onUploadingChange={setIsUploading}
                    currentImageUrl={formValues.image_url || undefined}
                    onImageChange={(imageUrl) => {
                      field.onChange(imageUrl || '')
                      setValue('image_url', imageUrl || '')
                    }}
                  />
                )}
              />
            </section>
          </div>

          <div className="hd-optional">
            <details className="hd-panel" open={isEdit && !!(item?.purchase_year || item?.purchase_amount != null || item?.durability_years || item?.is_depreciation_target || item?.is_disposed)}>
              <summary><Receipt size={18} />購入・償却・廃棄<ChevronDown size={17} /></summary>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  {...register('purchase_year', {
                    setValueAs: (value) => value == null || value === '' ? undefined : Number(value)
                  })}
                  type="number"
                  min={1900} max={2100}
                  label="購入年"
                  placeholder="例: 2023"
                  value={formValues.purchase_year?.toString() || ''}
                />
                <Input
                  {...register('purchase_amount', {
                    setValueAs: (value) => value == null || value === '' ? undefined : Number(value)
                  })}
                  type="number"
                  label="購入金額"
                  placeholder="例: 150000"
                  startContent={<span className="text-default-400 text-sm">¥</span>}
                  value={formValues.purchase_amount?.toString() || ''}
                />
                <Input
                  {...register('durability_years', {
                    setValueAs: (value) => value == null || value === '' ? undefined : Number(value)
                  })}
                  type="number"
                  min={1} max={100}
                  label="耐用年数"
                  placeholder="例: 5"
                  endContent={<span className="text-default-400 text-sm">年</span>}
                  value={formValues.durability_years?.toString() || ''}
                />
                <div className="flex flex-col gap-3">
                  <Controller
                    name="is_depreciation_target"
                    control={control}
                    render={({ field }) => (
                      <Switch
                        isSelected={formValues.is_depreciation_target || false}
                        onValueChange={(value) => {
                          field.onChange(value)
                          setValue('is_depreciation_target', value)
                        }}
                      >
                        減価償却対象
                      </Switch>
                    )}
                  />
                  <Controller
                    name="is_disposed"
                    control={control}
                    render={({ field }) => (
                      <Switch
                        isSelected={formValues.is_disposed || false}
                        isDisabled={item?.is_on_loan && !item.is_disposed}
                        onValueChange={(value) => {
                          field.onChange(value)
                          setValue('is_disposed', value)
                        }}
                      >
                        廃棄済み
                      </Switch>
                    )}
                  />
                </div>
              </div>
            </details>
            <details ref={wiring} className="hd-panel" open={isEdit && !!(item?.connection_names?.length || item?.cable_color_pattern?.length)}>
              <summary onClick={() => {
                // Let the browser expand the disclosure before measuring it.
                requestAnimationFrame(() => {
                  if (wiring.current?.open) wiring.current.scrollIntoView({ block: 'nearest' })
                })
              }}>
                <Cable size={18} />接続・配線情報<ChevronDown size={17} />
              </summary>
              <div className="grid grid-cols-1 gap-6">
                <Controller
                  name="connection_names"
                  control={control}
                  render={({ field }) => (
                    <ConnectorInput
                      label="接続端子"
                      inputValue={connectorDraft}
                      onInputChange={setConnectorDraft}
                      values={field.value ?? []}
                      onChange={field.onChange}
                      maxItems={20}
                    />
                  )}
                />

                <Controller
                  name="cable_color_pattern"
                  control={control}
                  render={({ field }) => (
                    <CableColorInput
                      label="ケーブル色パターン"
                      values={formValues.cable_color_pattern || []}
                      onChange={(values) => {
                        field.onChange(values)
                        setValue('cable_color_pattern', values)
                      }}
                      maxItems={10}
                      connectionNames={formValues.connection_names || []}
                      currentItemId={itemId}
                    />
                  )}
                />
              </div>
            </details>
          </div>
        </div>
        {(submitError || Object.keys(errors).length > 0) && (
          <Card className="mt-4">
            <CardBody>
              {submitError && (
                <p role="alert" className="text-danger mb-2">{submitError}</p>
              )}
              {Object.keys(errors).length > 0 && (
                <Snippet color="warning" variant="flat" symbol="⚠️">
                  入力に不備があります。必須項目を確認してください。
                </Snippet>
              )}
            </CardBody>
          </Card>
        )}

        <div className="hd-form-actions">
          {connectorDraft.trim() && (
            <button type="button" className="hd-port-draft" onClick={() => {
              if (!wiring.current) return
              wiring.current.open = true
              const input = wiring.current.querySelector('input')
              input?.focus()
              input?.scrollIntoView({ block: 'center' })
            }}>入力中の端子を追加するか、入力をクリアしてください。</button>
          )}
          {isEdit && (
            <Button
              color="danger"
              variant="light"
              startContent={<Trash2 size={16} />}
              onPress={handleDelete}
              isLoading={deleteItemMutation.isPending}
              size="sm"
              className="text-xs sm:text-sm w-full sm:w-auto"
            >
              削除
            </Button>
          )}
          <div className="flex">
            <Button
              variant="flat"
              isDisabled={createItemMutation.isPending || updateItemMutation.isPending || setItemTagsMutation.isPending}
              size="sm"
              className="text-xs sm:text-sm order-2 sm:order-1 w-full sm:w-auto"
              onPress={() => navigate(origin)}
            >
              キャンセル
            </Button>
            <Button
              type="submit"
              color="primary"
              startContent={<Save size={16} />}
              isLoading={createItemMutation.isPending || updateItemMutation.isPending || setItemTagsMutation.isPending}
              size="sm"
              className="text-xs sm:text-sm order-1 sm:order-2 w-full sm:w-auto"
              isDisabled={isUploading || !!connectorDraft.trim() || isDuplicateId || !formValues.name?.trim() || !formValues.label_id?.trim() || isCheckingDuplicate}
            >
              {isEdit || createdItem ? '更新' : '登録'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
