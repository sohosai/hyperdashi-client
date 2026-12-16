import { itemsService, containerService } from '@/services'
import { useState, useRef, useEffect, useCallback } from 'react'
import { ScanLine, Keyboard } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Modal, ModalContent, ModalHeader, ModalBody, Button, Input } from '@heroui/react'
import type { Html5Qrcode } from 'html5-qrcode'

// start() resolves when the stream is attached. isScanning only becomes true
// on the first video frame, which can arrive after the dialog has closed.
async function releaseCamera(scanner: Html5Qrcode) {
  try {
    await scanner.stop()
    scanner.clear()
  } catch (error) {
    // Before the first frame the library stops the tracks, then tries to
    // remove a canvas it has not created yet.
    if (scanner.isScanning) throw error
  }
}

export function ScannerDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const [searchId, setSearchId] = useState('')
  const [searchError, setSearchError] = useState('')
  const [isScanning, setIsScanning] = useState(false)
  const cameraSession = useRef<symbol | null>(null)
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null)
  const qrScannerElementId = 'qr-scanner-container'

  const [searching, setSearching] = useState(false)
  const searchRequest = useRef<symbol | null>(null)
  const stopCamera = useCallback(() => {
    cameraSession.current = null
    const scanner = html5QrCodeRef.current
    html5QrCodeRef.current = null
    setIsScanning(false)
    if (scanner) {
      releaseCamera(scanner).catch(() => setSearchError('カメラの停止に失敗しました。'))
    }
  }, [])

  const handleModalClose = useCallback(() => {
    searchRequest.current = null
    setSearching(false)
    stopCamera()
    setSearchId('')
    setSearchError('')
    onClose()
  }, [stopCamera, onClose])

  const searchItemById = useCallback(async (id: string) => {
    const label = id.trim()
    if (!label) {
      setSearchError('IDを入力してください')
      return
    }
    if (searchRequest.current) return
    const request = Symbol()
    searchRequest.current = request
    setSearching(true)
    setSearchError('')
    try {
      let destination: string
      try {
        const item = await itemsService.getByLabelId(label)
        destination = `/items/${item.id}`
      } catch (error) {
        if ((error as {status?: number}).status !== 404) throw error
        await containerService.getContainer(label)
        destination = `/items?${new URLSearchParams({ container_id: label, storage_type: 'container' })}`
      }
      if (request === searchRequest.current) {
        handleModalClose()
        navigate(destination)
      }
    } catch (error) {
      if (request === searchRequest.current) {
        const missing = (error as {status?: number}).status === 404
        setSearchError(missing ? '該当する備品またはコンテナが見つかりません' : '検索に失敗しました。接続を確認してください。')
      }
    } finally {
      if (request === searchRequest.current) {
        searchRequest.current = null
        setSearching(false)
      }
    }
  }, [navigate, handleModalClose])

  const startCamera = async () => {
    setIsScanning(true)
    setSearchError('')
    const session = Symbol()
    cameraSession.current = session
    let scanner: Html5Qrcode
    try {
      const { Html5Qrcode } = await import('html5-qrcode')
      if (cameraSession.current !== session) return
      scanner = new Html5Qrcode(qrScannerElementId)
    } catch {
      if (cameraSession.current === session) {
        stopCamera()
        setSearchError('読み取り機能を起動できませんでした。ラベルIDを入力してください。')
      }
      return
    }
    const detected = (code: string) => {
      if (cameraSession.current !== session) return
      setSearchId(code)
      stopCamera()
      void searchItemById(code)
    }
    await new Promise(requestAnimationFrame)
    for (const facingMode of ['environment', 'user']) {
      if (cameraSession.current !== session) return
      try {
        await scanner.start({ facingMode }, { fps: 10, qrbox: 220 }, detected, () => {})
        // The dialog can close while the browser waits for camera permission.
        if (cameraSession.current === session) html5QrCodeRef.current = scanner
        else await releaseCamera(scanner)
        return
      } catch {
        if (cameraSession.current !== session) return
      }
    }
    stopCamera()
    setSearchError('カメラを起動できません。アクセス許可を確認するか、ラベルIDを入力してください。')
  }

  useEffect(() => () => {
    searchRequest.current = null
    stopCamera()
  }, [stopCamera])


  return (
    <Modal isOpen onClose={handleModalClose} placement="center" scrollBehavior="inside" size="md">
      <ModalContent>
        <ModalHeader className="items-center gap-2"><ScanLine size={21} />コード読み取り</ModalHeader>
        <ModalBody className="pb-6 gap-4">
          <p className="text-sm text-default-600">備品やコンテナのQRコード・バーコードを枠内に合わせてください。</p>
          <div id={qrScannerElementId} className={isScanning ? 'overflow-hidden rounded-xl min-h-40' : 'hidden'} />
          {isScanning
            ? <Button onPress={stopCamera} variant="flat" color="danger">停止</Button>
            : <Button onPress={startCamera} color="primary" startContent={<ScanLine size={18} />}>カメラで読み取り</Button>}
          {!window.isSecureContext && <p className="text-warning text-sm">カメラを使用するにはHTTPS接続が必要です。</p>}
          <form className="flex items-center gap-2" onSubmit={e => {
            e.preventDefault()
            void searchItemById(searchId)
          }}>
            <Input value={searchId} autoFocus aria-label="ラベルID" placeholder="ラベルIDを入力"
              startContent={<Keyboard className="text-default-500" size={19} />}
              onValueChange={value => { setSearchId(value); setSearchError('') }} />
            <Button type="submit" isDisabled={!searchId.trim()} isLoading={searching} variant="flat">検索</Button>
          </form>
          {searchError && <p role="alert" className="text-danger text-sm">{searchError}</p>}
          <Button variant="light" onPress={handleModalClose}>キャンセル</Button>
        </ModalBody>
      </ModalContent>
    </Modal>
  )
}
