'use client'

import { useEffect, useState } from 'react'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { PageHeader } from '@/components/ui/PageHeader'
import { complaintsAPI } from '@/lib/api'
import { StatusBadge } from '@/components/ui/Badges'
import { timeAgo } from '@/lib/utils'
import { Star, ShieldCheck } from 'lucide-react'

export default function CitizensPage() {
  const [resolved, setResolved] = useState<any[]>([])
  const [stats, setStats] = useState<any>(null)

  useEffect(() => {
    complaintsAPI.list({ status: 'resolved', limit: 10 }).then((r) => setResolved(r.data)).catch(() => {})
    complaintsAPI.stats().then(setStats).catch(() => {})
  }, [])

  return (
    <DashboardShell allowedRoles={["department_head", "cm_office", "admin"]}>
      <div className="page-container">
        <PageHeader
          eyebrow="10 — Transparency Layer"
          title="Citizen engagement."
          description="Citizens track complaints, verify completion, and reject fake closures. Departments cannot close a complaint without citizen sign-off."
        />

        <div className="grid grid-cols-4 gap-4">
          <div className="card p-5">
            <div className="stat-number">{stats?.resolved ?? '—'}</div>
            <div className="stat-label">Total resolved</div>
          </div>
          <div className="card p-5">
            <div className="stat-number text-signal">4.2</div>
            <div className="stat-label">Avg. citizen rating</div>
          </div>
          <div className="card p-5">
            <div className="stat-number">89%</div>
            <div className="stat-label">Verification rate</div>
          </div>
          <div className="card p-5">
            <div className="stat-number">12</div>
            <div className="stat-label">Fake closures rejected</div>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-bold text-ash-800 mb-4">Pending citizen verification</h3>
          <div className="space-y-3">
            {resolved.map((c) => (
              <div key={c.id} className="flex items-center justify-between p-3 bg-ink-700 rounded">
                <div className="flex items-center gap-3">
                  <ShieldCheck size={16} className={c.citizen_verified ? 'text-status-green' : 'text-ash-500'} />
                  <div>
                    <p className="text-xs font-medium text-ash-800">{c.title}</p>
                    <p className="text-2xs text-ash-600">{c.complaint_number} — resolved {timeAgo(c.resolved_at || c.created_at)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {c.citizen_rating && (
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} size={11} className={i < c.citizen_rating ? 'fill-signal text-signal' : 'text-ink-600'} />
                      ))}
                    </div>
                  )}
                  <StatusBadge status={c.citizen_verified ? 'closed' : 'resolved'} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardShell>
  )
}
