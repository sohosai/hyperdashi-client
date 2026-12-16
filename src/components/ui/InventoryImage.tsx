import { useState } from 'react'
import { ImageOff } from 'lucide-react'

interface InventoryImageProps {
  src: string
  alt: string
  className: string
  thumbnail?: boolean
  expandable?: boolean
}

export function InventoryImage({ src, alt, className, thumbnail, expandable }: InventoryImageProps) {
  const [failedUrl, setFailedUrl] = useState<string>()
  if (failedUrl === src) {
    return (
      <span
        role="img"
        aria-label="画像を読み込めません"
        title={alt + 'の画像を読み込めません'}
        className={`flex items-center justify-center gap-2 rounded bg-default-100 text-default-500 text-sm ${thumbnail ? 'w-10 h-10' : 'w-full min-h-24'}`}
      >
        <ImageOff size={18} />
        {!thumbnail && '画像を読み込めません'}
      </span>
    )
  }
  const image = <img src={src} alt={alt} className={className} onError={() => setFailedUrl(src)} />
  return expandable ? (
    <a href={src} target="_blank" rel="noopener noreferrer" title="クリックで拡大表示">{image}</a>
  ) : image
}
