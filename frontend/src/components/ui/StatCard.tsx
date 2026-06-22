import { cn } from '@/lib/utils'
import { ArrowUp, ArrowDown } from 'lucide-react'

interface StatCardProps {
  label: string
  value: string | number
  sublabel?: string
  trend?: { value: number; direction: 'up' | 'down' }
  accent?: boolean
}

export function StatCard({ label, value, sublabel, trend, accent }: StatCardProps) {
  return (
    <div className={cn('card p-5', accent && 'border-signal/30')}>
      <div className="divider w-8 mb-4" />
      <div className={cn('stat-number', accent && 'text-signal')}>{value}</div>
      <div className="stat-label">{label}</div>
      {sublabel && <div className="text-2xs text-ash-500 mt-2">{sublabel}</div>}
      {trend && (
        <div className={cn(
          'flex items-center gap-1 mt-2 text-2xs font-semibold',
          trend.direction === 'up' ? 'text-status-red' : 'text-status-green'
        )}>
          {trend.direction === 'up' ? <ArrowUp size={10} /> : <ArrowDown size={10} />}
          {trend.value}%
        </div>
      )}
    </div>
  )
}
