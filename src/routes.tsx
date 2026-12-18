import { lazy } from 'react'
import { Routes, Route, Link } from 'react-router-dom'
import { Layout } from '@/components/layout/Layout'
import { Dashboard } from '@/pages/dashboard/Dashboard'

const ItemsList = lazy(() => import('@/pages/items/ItemsList').then(({ ItemsList }) => ({ default: ItemsList })))
const ItemDetail = lazy(() => import('@/pages/items/ItemDetail').then(({ ItemDetail }) => ({ default: ItemDetail })))
const ItemForm = lazy(() => import('@/pages/items/ItemForm').then(({ ItemForm }) => ({ default: ItemForm })))
const LoanForm = lazy(() => import('@/pages/loans/LoanForm').then(({ LoanForm }) => ({ default: LoanForm })))
const LoansList = lazy(() => import('@/pages/loans/LoansList').then(({ LoansList }) => ({ default: LoansList })))
const CableColorsList = lazy(() => import('@/pages/cable-colors/CableColorsList').then(({ CableColorsList }) => ({ default: CableColorsList })))
const LabelGenerator = lazy(() => import('@/pages/labels/LabelGenerator').then(({ LabelGenerator }) => ({ default: LabelGenerator })))
const ContainersList = lazy(() => import('@/pages/containers/ContainersList').then(({ ContainersList }) => ({ default: ContainersList })))
const ContainerDetail = lazy(() => import('@/pages/containers/ContainerDetail').then(({ ContainerDetail }) => ({ default: ContainerDetail })))
const ContainerForm = lazy(() => import('@/pages/containers/ContainerForm').then(({ ContainerForm }) => ({ default: ContainerForm })))
const ConnectorsList = lazy(() => import('@/pages/connectors/ConnectorsList').then(({ ConnectorsList }) => ({ default: ConnectorsList })))

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="items">
          <Route index element={<ItemsList />} />
          <Route path="new" element={<ItemForm />} />
          <Route path=":id" element={<ItemDetail />} />
          <Route path=":id/edit" element={<ItemForm />} />
        </Route>
        <Route path="loans">
          <Route index element={<LoansList />} />
          <Route path="new" element={<LoanForm />} />
        </Route>
        <Route path="cable-colors" element={<CableColorsList />} />
        <Route path="connectors" element={<ConnectorsList />} />
        <Route path="labels" element={<LabelGenerator />} />
        <Route path="containers">
          <Route index element={<ContainersList />} />
          <Route path="new" element={<ContainerForm />} />
          <Route path=":id" element={<ContainerDetail />} />
          <Route path=":id/edit" element={<ContainerForm />} />
        </Route>
        <Route path="*" element={
          <section className="text-center py-16">
            <h1 className="text-2xl font-bold mb-4">ページが見つかりません</h1>
            <Link className="text-primary underline" to="/">ダッシュボードに戻る</Link>
          </section>
        } />
      </Route>
    </Routes>
  )
}
