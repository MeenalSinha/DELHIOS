'use client'

import { useEffect, useState } from 'react'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { PageHeader } from '@/components/ui/PageHeader'
import { escalationsAPI } from '@/lib/api'
import { timeAgo, cn } from '@/lib/utils'
import { ArrowUpCircle, CheckCircle2, Clock } from 'lucide-react'

const LEVEL_LABELS: Record<string, string> = {
  department: 'Department',
  supervisor: 'Supervisor',
  commissioner: 'Commissioner',
  cm_office: 'CM Office',
}

const TRIGGER_LABELS: Record<string, string> = {
  auto_sla: 'SLA breach',
  auto_cluster: 'Complaint clustering',
  manual: 'Manual escalation',
  citizen: 'Citizen dissatisfaction',
}

export default function EscalationsPage() {
  const [escalations, setEscalations] = useState<any[]>([])
  const [filter, setFilter] = useState<'all' | 'open' | 'resolved'>('all')

  useEffect(() => {
    escalationsAPI.list().then(setEscalations).catch(() => {})
  }, [])

  const filtered = escalations.filter((e) => {
    if (filter === 'open') return !e.resolved
    if (filter === 'resolved') return e.resolved
    return true
  })

  const openCount = escalations.filter((e) => !e.resolved).length

  return (
    <DashboardShell>
      <div className="page-container">
        <PageHeader
          eyebrow="07 — Smart Escalation Engine"
          title="Escalation tracker."
          description="Complaints escalate automatically on SLA breach, complaint clustering, citizen dissatisfaction, or critical infrastructure involvement — flowing Department → Supervisor → Commissioner → CM Office."
          meta={`${openCount} open escalations`}
        />

        {/* Flow diagram */}
        <div className="card p-5">
          <div className="flex items-center justify-between">
            {['Complaint', 'Department', 'Supervisor', 'Commissioner', 'CM Office'].map((stage, i) => (
              <div key={stage} className="flex items-center flex-1">
                <div className="flex flex-col items-center gap-1.5 flex-shrink-0">
                  <div className={cn(
                    'w-8 h-8 rounded-full flex items-center justify-center text-2xs font-bold',
                    i === 0 ? 'bg-ink-600 text-ash-700' : 'bg-signal-muted border border-signal/30 text-signal'
                  )}>
                    {i + 1}
                  </div>
                  <span className="text-2xs text-ash-600 text-center">{stage}</span>
                </div>
                {i < 4 && <div className="flex-1 h-px bg-ink-600 mx-1" />}
              </div>
            ))}
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex items-center gap-2">
          {(['all', 'open', 'resolved'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                'px-3 py-1.5 text-2xs font-medium rounded capitalize transition-colors',
                filter === f ? 'bg-signal text-ink' : 'bg-ink-700 text-ash-600 hover:text-ash-800'
              )}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="card divide-y divide-ink-700">
          {filtered.length === 0 && (
            <p className="text-xs text-ash-600 p-6 text-center">No escalations match this filter.</p>
          )}
          {filtered.map((e) => (
            <div key={e.id} className="flex items-start gap-3 p-4">
              {e.resolved ? (
                <CheckCircle2 size={16} className="text-status-green mt-0.5 flex-shrink-0" />
              ) : (
                <ArrowUpCircle size={16} className="text-status-red mt-0.5 flex-shrink-0" />
              )}
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-ash-800">
                    Escalated to {LEVEL_LABELS[e.to_level] || e.to_level}
                  </p>
                  <span className="text-2xs text-ash-500 flex items-center gap-1">
                    <Clock size={10} /> {timeAgo(e.created_at)}
                  </span>
                </div>
                <p className="text-xs text-ash-600 mt-0.5">{e.reason}</p>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="badge-blue">{TRIGGER_LABELS[e.triggered_by] || e.triggered_by}</span>
                  <span className={e.resolved ? 'badge-green' : 'badge-red'}>
                    {e.resolved ? 'Resolved' : 'Open'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  )
}
