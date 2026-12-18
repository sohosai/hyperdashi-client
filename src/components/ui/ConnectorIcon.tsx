import { Plug, Zap } from 'lucide-react'
import { connectorSearchKey, splitConnector } from '@/utils/connectors'
import './connectors.css'

// Simplified front views of the common connector families in the catalog.
export function ConnectorIcon({ name }: { name: string }) {
  const key = connectorSearchKey(splitConnector(name).name)
  const contact = 'var(--contact)'
  function shape() {
    switch (key) {
      case 'usbc':
      case 'usbtypec':
        return <><rect x="3" y="7" width="30" height="14" rx="7" /><path d="M11 14h14" stroke={contact} strokeWidth="3" /></>
      case 'usba':
      case 'usbtypea':
        return <><rect x="4" y="6" width="28" height="16" rx="2" /><path d="M8 11h20" strokeWidth="3" />
          <path d="M11 13v2m5-2v2m4-2v2m5-2v2" stroke={contact} /></>
      case 'hdmi':
        return <><path d="M3 7h30v9l-5 5H8l-5-5Z" /><path d="M8 12h20" /><path d="M10 15h16" stroke={contact} strokeDasharray="1 3" /></>
      case 'displayport':
      case 'dp':
        return <><path d="M3 7h30v14H9l-6-6Z" /><path d="M8 12h20" /><path d="M11 15h16" stroke={contact} strokeDasharray="1 3" /></>
      case 'minidisplayport':
        return <><rect x="7" y="5" width="22" height="18" rx="2" /><path d="M11 11h14v6H11z" stroke={contact} /></>
      case 'microusb':
      case 'miniusb':
        return <><path d={key === 'microusb' ? 'M6 9h24l3 5v5H3v-5Z' : 'M7 6h22v5l3 3v7H4v-7l3-3Z'} /><path d="M11 15h14" stroke={contact} strokeWidth="3" /></>
      case 'rj45':
      case 'ethernet':
      case 'lan':
        return <><path d="M5 5h26v15h-6v4H11v-4H5Z" /><path d="M9 9h18" stroke={contact} strokeWidth="4" strokeDasharray=".1 3" /></>
      case 'xlr':
      case 's端子':
        return <><circle cx="18" cy="14" r="11" /><path d="M16 3v3h4V3" />
          <path d={key === 'xlr' ? 'M13 12h.1m9.9 0h.1M18 19h.1' : 'M13 12h.1M23 12h.1M15 18h.1M21 18h.1'} strokeWidth="3.5" stroke={contact} /></>
      case 'dvi':
      case 'vga':
        return <><path d="M4 6h28l-3 16H7Z" /><path d={key === 'dvi' ? 'M9 10h11m-11 4h11m-11 4h11' : 'M9 10h18m-17 4h16m-15 4h14'} stroke={contact} strokeDasharray=".1 3.5" strokeWidth="2.5" />
          {key === 'dvi' && <path d="M23 14h4" />}</>
      case 'lightning':
        return <><rect x="7" y="3" width="22" height="21" rx="4" /><path d="M7 19h22" /><path d="M12 9v5m4-5v5m4-5v5m4-5v5" stroke={contact} /></>
      case 'rca':
      case '3.5mm':
      case '3.5mmオーディオ':
      case 'bnc':
      case 'sdi':
        return <><circle cx="18" cy="14" r="10" /><circle cx="18" cy="14" r="5" stroke={contact} />
          {(key === 'bnc' || key === 'sdi') && <path d="M5 12v4m26-4v4M18 14h.1" strokeWidth="3" />}</>
      default:
        return null
    }
  }
  const drawing = shape()
  const Fallback = key.startsWith('thunderbolt') ? Zap : Plug
  return (
    <span className="hd-port-icon" aria-hidden="true">
      {drawing ? <svg viewBox="0 0 36 28" fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round">{drawing}</svg> : <Fallback />}
    </span>
  )
}
