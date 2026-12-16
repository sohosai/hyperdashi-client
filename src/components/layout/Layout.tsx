import { Suspense, useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useOutletContext, useNavigate } from 'react-router-dom'
import { Button, ModalFooter, Dropdown, DropdownItem, DropdownMenu, DropdownTrigger, Modal, ModalBody, ModalContent, ModalHeader } from '@heroui/react'
import {
  Archive, ArrowLeftRight, Boxes, ChevronDown, CircleHelp, LayoutGrid, Menu, Moon,
  Package, PackagePlus, Palette, Plug, Plus, ScanLine, Search, Sun, Tags,
} from 'lucide-react'
import { useTheme } from '@/contexts/ThemeContext'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { VersionDisplay } from '@/components/ui/VersionDisplay'
import { ConnectionStatus } from '@/components/ui/ConnectionStatus'
import { PageBoundary } from './PageBoundary'
import { ScannerDialog } from './ScannerDialog'
import { QuickSearch } from './QuickSearch'

const pages = [
  { to: '/', label: 'ダッシュボード', short: 'ホーム', icon: LayoutGrid },
  { to: '/items', label: '備品管理', short: '備品', icon: Package },
  { to: '/loans', label: '貸出管理', short: '貸出', icon: ArrowLeftRight },
  { to: '/containers', label: 'コンテナ管理', short: 'コンテナ', icon: Archive },
  { to: '/labels', label: 'ラベル生成', icon: Tags },
  { to: '/connectors', label: '接続端子管理', icon: Plug },
  { to: '/cable-colors', label: 'ケーブル色管理', icon: Palette },
]
const create = [
  { to: '/items/new', label: '備品登録', icon: PackagePlus },
  { to: '/containers/new', label: 'コンテナ作成', icon: Boxes },
  { to: '/loans/new', label: '貸出登録', icon: ArrowLeftRight },
]
type Overlay = 'scan' | 'find' | 'menu' | 'help'

type Confirmation = {
  action: string
  subject: string
  onConfirm: () => void
}

export function useWorkspace() {
  return useOutletContext<{ openScanner: () => void; confirm: (action: Confirmation) => void }>()
}

function Brand() {
  return <Link to="/" className="hd-brand"><img src="/hyperdashi.svg" alt="" />HyperDashi</Link>
}

function Navigation({ onClose, onHelp }: { onClose: () => void; onHelp: () => void }) {
  const { theme, toggleTheme } = useTheme()
  return (
    <>
      <nav className="hd-nav" aria-label="メインナビゲーション">
        {pages.map(({ to, label, icon: Icon }, i) => (
          <div key={to}>
            {i === 0 && <p>メイン</p>}
            {i === 4 && <p>ツール・設定</p>}
            <NavLink to={to} onClick={onClose} end={to === '/'}>
              <Icon size={19} />{label}
            </NavLink>
          </div>
        ))}
      </nav>
      <div className="hd-nav-bottom">
        <button onClick={toggleTheme}>
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          {theme === 'dark' ? 'ライトモード' : 'ダークモード'}
        </button>
        <button onClick={onHelp}><CircleHelp size={18} />使い方</button>
        <ConnectionStatus />
      </div>
    </>
  )
}

export function Layout() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const [pending, confirm] = useState<Confirmation>()

  const wide = useMediaQuery('(min-width: 1200px)')
  const [overlay, setOverlay] = useState<Overlay>()
  const close = useCallback(() => setOverlay(undefined), [])
  const openScanner = () => setOverlay('scan')
  const current = pages.find(page => pathname === page.to || pathname.startsWith(page.to + '/'))
  useEffect(() => {
    close()
    confirm(undefined)
    document.title = `${current?.label ?? 'ページが見つかりません'} | HyperDashi`
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, current, close])
  useEffect(() => {
    if (wide && overlay === 'menu') close()
  }, [wide, overlay, close])
  useEffect(() => {
    function find(event: KeyboardEvent) {
      if (event.isComposing || event.defaultPrevented || document.querySelector('[role=dialog], [role=menu]')) return
      const editing = event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable="true"]')
      if (((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') ||
          (!editing && event.key === '/' && !event.altKey && !event.metaKey && !event.ctrlKey)) {
        event.preventDefault()
        setOverlay('find')
      }
    }
    window.addEventListener('keydown', find)
    return () => window.removeEventListener('keydown', find)
  }, [])
  const nav = <Navigation onClose={close} onHelp={() => setOverlay('help')} />
  const formPage = /\/(new|edit)$/.test(pathname)
  return (
    <div className={`hd-shell${formPage ? ' hd-form-page' : ''}`}>
      <a href="#content" className="hd-skip">本文へ移動</a>
      <aside className="hd-sidebar">
        <Brand />
        {wide && nav}
      </aside>
      <div className="hd-workspace">
        <header className="hd-topbar">
          <button className="hd-icon hd-menu-trigger" aria-label="メニューを開く"
            aria-expanded={overlay === 'menu'} onClick={() => setOverlay('menu')}><Menu size={21} /></button>
          <Brand />
          <button onClick={() => setOverlay('find')} className="hd-search-trigger" aria-label="備品・コンテナを検索">
            <Search size={18} /><span>備品・コンテナを検索</span><kbd>{/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</kbd>
          </button>
          <button className="hd-btn hd-scan-trigger" onClick={openScanner} aria-label="コードを読み取る">
            <ScanLine size={18} />スキャン
          </button>
          <Dropdown placement="bottom-end">
            <DropdownTrigger>
              <button className="hd-btn hd-primary" aria-label="新規登録メニュー">
                <Plus size={18} /><span>新規登録</span><ChevronDown size={15} />
              </button>
            </DropdownTrigger>
            <DropdownMenu aria-label="新規登録">
              {create.map(({ to, label, icon: Icon }) =>
                <DropdownItem key={to} onPress={() => navigate(to, {
                  state: pathname === to.split('/new')[0] ? { list: pathname + search } : undefined,
                })} startContent={<Icon size={18} />}>{label}</DropdownItem>)}
            </DropdownMenu>
          </Dropdown>
        </header>
        <main tabIndex={-1} id="content" className="hd-content">
          <PageBoundary key={pathname}>
            <Suspense fallback={<div className="hd-empty" role="status">読み込み中…</div>}>
              <Outlet context={{ openScanner, confirm }} />
            </Suspense>
          </PageBoundary>
        </main>
      </div>
      {!formPage && (
        <nav className="hd-mobile" aria-label="モバイルナビゲーション">
          {pages.slice(0, 4).map(({ to, short, icon: Icon }) =>
            <NavLink key={to} to={to} end={to === '/'}><Icon size={21} />{short}</NavLink>)}
          <button onClick={openScanner} aria-label="コードを読み取る"><ScanLine size={23} />スキャン</button>
        </nav>
      )}
      <Modal isOpen={overlay === 'menu'} onClose={close} placement="top" scrollBehavior="inside" size="sm">
        <ModalContent>
          <ModalHeader>メニュー</ModalHeader>
          <ModalBody className="hd-menu">{!wide && nav}</ModalBody>
        </ModalContent>
      </Modal>
      <Modal isOpen={overlay === 'help'} onClose={close} scrollBehavior="inside">
        <ModalContent>
          <ModalHeader>HyperDashi の使い方</ModalHeader>
          <ModalBody className="pb-6 text-sm space-y-2 leading-relaxed">
            <p><b>検索</b><br />Ctrl + K、⌘ + K または / で検索を開き、矢印キーと Enter で備品やコンテナを選びます。</p>
            <p><b>貸出と返却</b><br />ラベルをスキャンするか備品を検索し、詳細から貸出や返却を行えます。貸出管理では借用者名や学籍番号も検索できます。</p>
            <p><b>一覧の編集</b><br />PCで名称や場所をダブルクリックすると直接編集できます。複数の行を選ぶと一括操作が表示されます。</p>
            <VersionDisplay />
          </ModalBody>
        </ModalContent>
      </Modal>
      <Modal isOpen={!!pending} onClose={() => confirm(undefined)} placement="center" size="sm">
        <ModalContent>
          <ModalHeader>{pending?.action}の確認</ModalHeader>
          <ModalBody className="break-words">
            <p>{pending?.subject}を{pending?.action}しますか？</p>
          </ModalBody>
          <ModalFooter>
            <Button variant="flat" autoFocus onPress={() => confirm(undefined)}>キャンセル</Button>
            <Button color={pending?.action.includes('廃棄') ? 'danger' : 'primary'}
              onPress={() => { confirm(undefined); pending?.onConfirm() }}>{pending?.action}する</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
      {overlay === 'scan' && <ScannerDialog onClose={close} />}
      {overlay === 'find' && <QuickSearch onClose={close} />}
    </div>
  )
}
