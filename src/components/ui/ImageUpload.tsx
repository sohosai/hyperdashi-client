import { InventoryImage } from '@/components/ui/InventoryImage'
import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Button, Card, CardBody, Progress } from '@heroui/react'
import { Upload, X, Image as ImageIcon } from 'lucide-react'
import { imagesService } from '@/services/images'

interface ImageUploadProps {
  currentImageUrl?: string
  onImageChange: (imageUrl: string | null) => void
  onUploadingChange: (uploading: boolean) => void
  maxSize?: number // MB
}

export function ImageUpload({ 
  currentImageUrl, 
  onImageChange, 
  onUploadingChange,
  maxSize = 20 // MB 
}: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (!file || isUploading) return
    setError(null)
    setIsUploading(true)
    onUploadingChange(true)
    try {
      const response = await imagesService.upload(file)
      onImageChange(response.url)
    } catch {
      setError('画像のアップロードに失敗しました。もう一度お試しください。')
    } finally {
      setIsUploading(false)
      onUploadingChange(false)
    }
  }, [isUploading, onImageChange, onUploadingChange])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    disabled: isUploading,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp']
    },
    maxSize: maxSize * 1024 * 1024,
    multiple: false,
    onDropRejected: (rejectedFiles) => {
      const rejection = rejectedFiles[0]?.errors[0]
      if (rejection?.code === 'file-too-large') {
        setError(`ファイルサイズが${maxSize}MBを超えています`)
      } else if (rejection?.code === 'file-invalid-type') {
        setError('対応していないファイル形式です')
      } else {
        setError('ファイルの処理に失敗しました')
      }
    }
  })

  const removeImage = () => {
    onImageChange(null)
    setError(null)
  }

  return (
    <div className="space-y-4">
      <label className="text-sm font-medium">画像</label>
      
      {currentImageUrl ? (
        <Card className="relative">
          <CardBody className="p-4">
            <div className="relative">
              <InventoryImage
                src={currentImageUrl}
                alt="登録画像"
                className="w-full h-48 object-cover rounded-lg"
              />
              <Button
                isIconOnly
                color="danger"
                variant="flat"
                size="sm"
                className="absolute top-2 right-2"
                aria-label="画像を削除"
                onPress={removeImage}
              >
                <X size={16} />
              </Button>
            </div>
          </CardBody>
        </Card>
      ) : (
        <div 
          {...getRootProps()} 
          className={`border-2 border-dashed cursor-pointer transition-colors rounded-lg ${
            isDragActive ? 'border-primary bg-primary-50' : 'border-gray-300'
          }`}
        >
          <input {...getInputProps()} />
          <div className="p-8 text-center">
            <div className="flex flex-col items-center space-y-4">
              <div className="p-4 bg-gray-100 rounded-full">
                {isUploading ? (
                  <Upload className="animate-bounce" size={24} />
                ) : (
                  <ImageIcon size={24} />
                )}
              </div>
              
              {isUploading ? (
                <div className="w-full space-y-2">
                  <p className="text-sm">アップロード中...</p>
                  <Progress 
                    isIndeterminate
                    aria-label="画像をアップロード中"
                    color="primary"
                    className="w-full"
                  />
                </div>
              ) : (
                <>
                  <div>
                    <p className="text-lg font-medium">
                      {isDragActive ? 'ここにドロップ' : '画像をアップロード'}
                    </p>
                    <p className="text-sm text-gray-500">
                      ドラッグ&ドロップ または クリックして選択
                    </p>
                  </div>
                  <p className="text-xs text-gray-400">
                    JPEG, PNG, GIF, WebP (最大{maxSize}MB)
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-danger text-sm">{error}</p>
      )}
    </div>
  )
}