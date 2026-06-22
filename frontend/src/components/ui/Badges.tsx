import { cn } from '@/lib/utils'
import { STATUS_LABELS, SEVERITY_LABELS, CATEGORY_LABELS } from '@/types'

export function StatusBadge({ status }: { status: string }) {
  const variants: Record<string, string> = {
    submitted: 'badge-blue',
    assigned: 'badge-yellow',
    in_progress: 'badge-yellow',
    resolved: 'badge-green',
    closed: 'badge-green',
    escalated: 'badge-red',
    rejected: 'badge-red',
  }
  return <span className={variants[status] || 'badge-blue'}>{STATUS_LABELS[status] || status}</span>
}

export function SeverityBadge({ severity }: { severity: string }) {
  const variants: Record<string, string> = {
    low: 'badge-green',
    medium: 'badge-yellow',
    high: 'badge-yellow',
    critical: 'badge-red',
  }
  return <span className={variants[severity] || 'badge-blue'}>{SEVERITY_LABELS[severity] || severity}</span>
}

export function CategoryBadge({ category }: { category: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ash-700">
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: categoryDot(category) }} />
      {CATEGORY_LABELS[category] || category}
    </span>
  )
}

function categoryDot(category: string): string {
  const colors: Record<string, string> = {
    water: '#3B82F6', roads: '#F97316', electricity: '#EAB308',
    sanitation: '#22C55E', drainage: '#8B5CF6', public_safety: '#EF4444',
    environment: '#10B981', traffic: '#EC4899', healthcare: '#06B6D4', others: '#6B7280',
  }
  return colors[category] || '#6B7280'
}

export function RiskBadge({ risk }: { risk: string }) {
  const variants: Record<string, string> = {
    red: 'badge-red',
    yellow: 'badge-yellow',
    green: 'badge-green',
  }
  const labels: Record<string, string> = { red: 'Critical', yellow: 'Watch', green: 'Healthy' }
  return <span className={variants[risk] || 'badge-blue'}>{labels[risk] || risk}</span>
}
