import { useState } from 'react'
import { Input, Button, Spinner, Pagination } from '@heroui/react'
import { QrCode, Barcode, FileText, Download, RefreshCw } from 'lucide-react'
import { useMutation } from '@tanstack/react-query'
import { labelService, GenerateLabelsRequest } from '../../services'
import QRCode from 'react-qr-code'
import { ReactBarcode } from 'react-jsbarcode'
import qrCodeEncoder from 'qrcode'
import JsBarcode from 'jsbarcode'


const formats = [
  { type: 'qr', label: 'QRコード', icon: QrCode },
  { type: 'barcode', label: 'バーコード', icon: Barcode },
  { type: 'nothing', label: 'テキスト', icon: FileText },
] as const
type LabelType = typeof formats[number]['type']
const labelsPerPage = 49

export function LabelGenerator() {
  const [quantityInput, setQuantityInput] = useState('49')
  const quantity = Number(quantityInput)
  const validQuantity = Number.isInteger(quantity) && quantity >= 1 && quantity <= 1000
  const [saving, setSaving] = useState(false)
  const [pdfError, setPdfError] = useState('')
  const [recordType, setRecordType] = useState<LabelType>('qr')
  const [printedType, setPrintedType] = useState<LabelType>('qr')
  const [page, setPage] = useState(1)
  const [generatedLabels, setGeneratedLabels] = useState<string[]>([])

  const generateMutation = useMutation({
    mutationFn: (data: GenerateLabelsRequest) => labelService.generateLabels(data),
    onSuccess: (data, request) => {
      setPage(1)
      setPrintedType(request.record_type)
      setGeneratedLabels(data.visible_ids)
    }
  })

  const handleGenerate = () => {
    if (!validQuantity || generateMutation.isPending || saving) return
    setPdfError('')
    generateMutation.mutate({
      quantity,
      record_type: recordType
    })
  }

  const handleDownloadPDF = async () => {
    setSaving(true)
    setPdfError('')
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ])
      const totalPages = Math.ceil(generatedLabels.length / labelsPerPage)

      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
      })

      // 各ページごとに処理
      for (let pageIndex = 0; pageIndex < totalPages; pageIndex++) {
        const startIndex = pageIndex * labelsPerPage
        const endIndex = Math.min(startIndex + labelsPerPage, generatedLabels.length)
        const pageLabels = generatedLabels.slice(startIndex, endIndex)

        // 一時的なコンテナを作成（画面外に配置）
        const tempContainer = document.createElement('div')
        tempContainer.style.cssText = `
          width: 1050px;
          height: 1485px;
          background-color: #ffffff;
          border: 1px solid black;
          position: absolute;
          left: -9999px;
          top: 0;
          z-index: -1;
          color: #111;
          font-family: monospace;
        `

        // QRコードとバーコードを事前に生成
        const qrCanvases = new Map<string, HTMLCanvasElement>()
        const barcodeCanvases = new Map<string, HTMLCanvasElement>()
        
        if (printedType === 'qr') {
          for (const labelId of pageLabels) {
            const qrCanvas = document.createElement('canvas')
            qrCanvas.width = 100
            qrCanvas.height = 100
            qrCanvas.style.width = '100px'
            qrCanvas.style.height = '100px'
            
            await qrCodeEncoder.toCanvas(qrCanvas, labelId, {
              width: 100,
              margin: 0,
              color: {
                dark: '#ED6D1F',
                light: '#FFFFFF'
              }
            })
            qrCanvases.set(labelId, qrCanvas)
          }
        } else if (printedType === 'barcode') {
          for (const labelId of pageLabels) {
            const barcodeCanvas = document.createElement('canvas')
            barcodeCanvas.width = 150
            barcodeCanvas.height = 35
            barcodeCanvas.style.width = '150px'
            barcodeCanvas.style.height = '35px'
            
            JsBarcode(barcodeCanvas, labelId, {
              format: 'code128',
              height: 35,
              displayValue: false,
              lineColor: '#ED6D1F',
              margin: 0,
              background: '#FFFFFF'
            })
            barcodeCanvases.set(labelId, barcodeCanvas)
          }
        }

        // 各ラベルのDOM要素を作成
        for (const labelId of pageLabels) {
          const labelWrapper = document.createElement('div')
          
          if (printedType === 'qr') {
            labelWrapper.style.cssText = `
              display: inline-block;
              margin: 38.25px 0 0 10px;
              padding: 17.4285714px 17.4285714px 0 17.4285714px;
              height: 168.433px;
              border: 2px solid rgb(0, 0, 0);
              vertical-align: top;
            `
            
            // 事前に生成したQRコードを使用
            const qrContainer = document.createElement('div')
            qrContainer.style.cssText = 'display: flex; justify-content: center; margin-bottom: 5px;'
            
            const qrCanvas = qrCanvases.get(labelId)
            if (qrCanvas) {
              qrContainer.appendChild(qrCanvas)
            }
            
            // テキスト部分
            const textElement = document.createElement('p')
            textElement.style.cssText = `
              margin: 0;
              padding: 0;
              text-align: center;
              font-size: 27px;
              font-family: monospace;
              font-weight: bold;
              line-height: 1;
            `
            textElement.textContent = labelId
            
            labelWrapper.appendChild(qrContainer)
            labelWrapper.appendChild(textElement)
            
          } else if (printedType === 'barcode') {
            labelWrapper.style.cssText = `
              display: inline-block;
              margin: 58.6363636px 0 0 15px;
              padding: 15px 15px 5px 15px;
              height: 84px;
              width: 192px;
              border: 2px solid rgb(0, 0, 0);
              vertical-align: top;
            `
            
            // 事前に生成したバーコードを使用
            const barcodeContainer = document.createElement('div')
            barcodeContainer.style.cssText = 'display: flex; justify-content: center;'
            
            const barcodeCanvas = barcodeCanvases.get(labelId)
            if (barcodeCanvas) {
              barcodeContainer.appendChild(barcodeCanvas)
            }
            
            // テキスト部分（PDFでのずれを考慮して上に調整）
            const textElement = document.createElement('p')
            textElement.style.cssText = `
              margin: -8px 0 0 0;
              padding: 0;
              text-align: center;
              font-size: 18px;
              font-family: monospace;
              font-weight: bold;
              line-height: 1;
            `
            textElement.textContent = labelId
            
            labelWrapper.appendChild(barcodeContainer)
            labelWrapper.appendChild(textElement)
            
          } else { // nothing
            labelWrapper.style.cssText = `
              display: inline-flex;
              align-items: center;
              justify-content: center;
              margin: 38.25px 0 0 10px;
              padding: 17.4285714px 17.4285714px 0 17.4285714px;
              height: 168.433px;
              width: 134px;
              border: 2px solid rgb(0, 0, 0);
              vertical-align: top;
            `
            
            const textElement = document.createElement('p')
            textElement.style.cssText = `
              margin: 0;
              padding: 0;
              text-align: center;
              font-size: 16px;
              font-family: monospace;
              font-weight: bold;
              overflow: hidden;
              word-wrap: break-word;
              line-height: 1;
            `
            textElement.textContent = labelId
            
            labelWrapper.appendChild(textElement)
          }
          
          tempContainer.appendChild(labelWrapper)
        }

        document.body.appendChild(tempContainer)

        const canvas = await html2canvas(tempContainer, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
        }).finally(() => tempContainer.remove())

        // 2ページ目以降は新しいページを追加
        if (pageIndex > 0) {
          pdf.addPage()
        }

        // PDFに画像を追加
        const pdfWidth: number = pdf.internal.pageSize.getWidth()
        const pdfHeight: number = (canvas.height * pdfWidth) / canvas.width

        pdf.addImage({
          imageData: canvas,
          x: 0,
          y: 0,
          width: pdfWidth,
          height: pdfHeight,
        })
      }

      pdf.save(`labels_${printedType}_${new Date().toISOString().split('T')[0]}.pdf`)
    } catch {
      setPdfError('PDFの作成に失敗しました。もう一度お試しください。')
    } finally {
      setSaving(false)
    }
  }




  const pages = Math.ceil(generatedLabels.length / labelsPerPage)
  const start = (page - 1) * labelsPerPage
  const locked = saving || generateMutation.isPending

  function renderLabel(id: string, type: LabelType) {
    return (
      <div className="hd-label" key={id}>
        {type === 'qr' && <QRCode size={84} value={id} fgColor="#ED6D1F" />}
        {type === 'barcode' && <ReactBarcode value={id} options={{
          format: 'code128', height: 42, displayValue: false, lineColor: '#ED6D1F', margin: 0,
        }} />}
        <strong>{id}</strong>
      </div>
    )
  }

  return (
    <div className="hd-labels">
      <div className="hd-title"><h1>ラベル生成</h1></div>
      <div className="hd-label-settings hd-panel">
        <div>
          <h2>生成設定</h2>
          <div className="hd-segments" role="group" aria-label="ラベルタイプ">
            {formats.map(({ type, label, icon: Icon }) =>
              <button key={type} disabled={locked} aria-pressed={type === recordType}
                onClick={() => setRecordType(type)}>
                <Icon size={17} />{label}
              </button>)}
          </div>
          <Input type="number" label="生成数" value={quantityInput}
            onValueChange={value => { setQuantityInput(value); generateMutation.reset() }}
            isDisabled={locked} isInvalid={!validQuantity} errorMessage="1〜1000の整数を入力してください"
            min={1} max={1000} endContent={<span className="text-small text-default-500">枚</span>} />
          <p className="hd-caption">A4用紙1ページに最大49枚。生成すると新しいIDが発行されます。</p>
          {generateMutation.error && <p role="alert" className="text-danger">ラベルの生成に失敗しました。もう一度お試しください。</p>}
          <Button color="primary" onPress={handleGenerate} isDisabled={!validQuantity || locked}
            startContent={generateMutation.isPending ? <Spinner size="sm" /> : <RefreshCw size={16} />}>
            {generateMutation.isPending ? '生成中…' : 'ラベル生成'}
          </Button>
        </div>
        <figure aria-label="ラベルの見本">
          {renderLabel('SAMPLE', recordType)}
          <figcaption className="hd-caption">見本・発行前</figcaption>
        </figure>
      </div>
      {generatedLabels.length > 0 && (
        <section className="hd-panel mt-5">
          <div className="hd-section">
            <div>
              <h2>生成結果（{generatedLabels.length}件）</h2>
              <p className="hd-caption">{formats.find(format => format.type === printedType)?.label}・A4 {pages}ページ</p>
            </div>
            <Button color="primary" startContent={<Download size={17} />} onPress={handleDownloadPDF}
              isLoading={saving} isDisabled={generateMutation.isPending}>PDF保存</Button>
          </div>
          {pdfError && <p role="alert" className="text-danger px-5">{pdfError}</p>}
          {pages > 1 && <Pagination aria-label="生成ラベルのページ" className="mx-auto mb-4"
            isCompact showControls total={pages} page={page} onChange={setPage} />}
          <div id="pdf-target-area">
            {generatedLabels.slice(start, start + labelsPerPage).map(id => renderLabel(id, printedType))}
          </div>
        </section>
      )}
    </div>
  )
}