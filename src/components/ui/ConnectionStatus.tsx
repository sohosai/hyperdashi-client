import { useQuery } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { healthService } from '@/services'

export function ConnectionStatus() {
  const status = useQuery({
    queryKey: ['connection'],
    queryFn: () => healthService.ping(),
    refetchInterval: 30000,
    networkMode: 'always',
  })
  return (
    <button className="hd-connection" onClick={() => status.refetch()} disabled={status.isFetching}
      title="接続状態を再確認">
      <span className={status.isFetching ? 'bg-default-400' : status.data ? 'bg-emerald-500' : 'bg-danger'} />
      {status.isFetching ? '接続確認中' : status.data ? 'API接続済み' : 'API未接続'}
      <RefreshCw size={14} className={status.isFetching ? 'animate-spin' : ''} />
    </button>
  )
}