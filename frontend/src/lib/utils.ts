import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatNumber(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`
  return n.toString()
}

export function timeAgo(dateString: string): string {
  const date = new Date(dateString)
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)

  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  const months = Math.floor(days / 30)
  return `${months}mo ago`
}

export function riskColor(risk: string): string {
  switch (risk) {
    case 'red': return '#EF4444'
    case 'yellow': return '#EAB308'
    case 'green': return '#22C55E'
    default: return '#6B7280'
  }
}

export function severityColor(severity: string): string {
  switch (severity) {
    case 'critical': return '#EF4444'
    case 'high': return '#F97316'
    case 'medium': return '#EAB308'
    case 'low': return '#22C55E'
    default: return '#6B7280'
  }
}

export function categoryColor(category: string): string {
  const colors: Record<string, string> = {
    water: '#3B82F6',
    roads: '#F97316',
    electricity: '#EAB308',
    sanitation: '#22C55E',
    drainage: '#8B5CF6',
    public_safety: '#EF4444',
    environment: '#10B981',
    traffic: '#EC4899',
    healthcare: '#06B6D4',
    others: '#6B7280',
  }
  return colors[category] || '#6B7280'
}
