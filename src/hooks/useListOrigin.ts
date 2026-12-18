import { useLocation } from 'react-router-dom'

export function useListOrigin(fallback: string) {
  const { state } = useLocation()
  const list = state?.list
  return typeof list === 'string' && /^\/(items|containers|loans)(\?|$)/.test(list) ? list : fallback
}
