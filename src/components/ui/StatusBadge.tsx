import type { Item } from '@/types'

export function ItemStatus({ item }: { item: Pick<Item, 'is_disposed' | 'is_on_loan'> }) {
  if (item.is_disposed) return <span className="hd-badge">廃棄済み</span>
  return item.is_on_loan ? <span className="hd-badge hd-loaned">貸出中</span>
    : <span className="hd-badge hd-available">利用可能</span>
}

export function LoanStatus({ returned }: { returned: boolean }) {
  return returned ? <span className="hd-badge hd-available">返却済み</span>
    : <span className="hd-badge hd-loaned">貸出中</span>
}
