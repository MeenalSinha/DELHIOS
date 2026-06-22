'use client'

import { useEffect, useState } from 'react'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { PageHeader } from '@/components/ui/PageHeader'
import { notificationsAPI } from '@/lib/api'
import { timeAgo, cn } from '@/lib/utils'
import { MessageCircle, MessageSquare, Mail, Bell, CheckCheck } from 'lucide-react'

const CHANNEL_ICONS: Record<string, any> = {
  whatsapp: MessageCircle,
  sms: MessageSquare,
  email: Mail,
  push: Bell,
}

const CHANNEL_COLORS: Record<string, string> = {
  whatsapp: 'text-status-green',
  sms: 'text-status-blue',
  email: 'text-status-yellow',
  push: 'text-signal',
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([])
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    notificationsAPI.list().then(setNotifications).catch(() => {})
  }, [])

  const filtered = filter === 'all' ? notifications : notifications.filter((n) => n.channel === filter)
  const unreadCount = notifications.filter((n) => !n.is_read).length

  return (
    <DashboardShell>
      <div className="page-container max-w-3xl">
        <PageHeader
          eyebrow="13 — Notification System"
          title="Notifications."
          description="Delivered across WhatsApp, SMS, Email, and Push — every status change reaches the citizen automatically."
          meta={`${unreadCount} unread`}
        />

        <div className="flex items-center gap-2">
          {['all', 'whatsapp', 'sms', 'email', 'push'].map((ch) => (
            <button
              key={ch}
              onClick={() => setFilter(ch)}
              className={cn(
                'px-3 py-1.5 text-2xs font-medium rounded capitalize transition-colors',
                filter === ch ? 'bg-signal text-ink' : 'bg-ink-700 text-ash-600 hover:text-ash-800'
              )}
            >
              {ch}
            </button>
          ))}
        </div>

        <div className="card divide-y divide-ink-700">
          {filtered.length === 0 && (
            <p className="text-xs text-ash-600 p-6 text-center">No notifications in this channel yet.</p>
          )}
          {filtered.map((n) => {
            const Icon = CHANNEL_ICONS[n.channel] || Bell
            return (
              <div key={n.id} className="flex items-start gap-3 p-4">
                <div className={cn('mt-0.5', CHANNEL_COLORS[n.channel] || 'text-ash-500')}>
                  <Icon size={16} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-ash-800">{n.title}</p>
                    <span className="text-2xs text-ash-500">{timeAgo(n.sent_at)}</span>
                  </div>
                  <p className="text-xs text-ash-600 mt-0.5">{n.message}</p>
                </div>
                {n.is_read && <CheckCheck size={13} className="text-status-blue mt-0.5 flex-shrink-0" />}
              </div>
            )
          })}
        </div>
      </div>
    </DashboardShell>
  )
}
