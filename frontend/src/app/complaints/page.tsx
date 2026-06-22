'use client'

import { useEffect, useState, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatusBadge, SeverityBadge, CategoryBadge } from '@/components/ui/Badges'
import { complaintsAPI } from '@/lib/api'
import { timeAgo, cn } from '@/lib/utils'
import { Filter, ChevronLeft, ChevronRight, MapPin, Plus, Search, X } from 'lucide-react'
import { CATEGORY_LABELS } from '@/types'
import { useAuthStore } from '@/store/auth'

function ComplaintsPageContent() {
  const { user } = useAuthStore()
  const searchParams = useSearchParams()
  const [complaints, setComplaints] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '')
  const [selected, setSelected] = useState<any>(null)
  const limit = 12

  useEffect(() => {
    const params: any = { page, limit }
    if (statusFilter) params.status = statusFilter
    if (categoryFilter) params.category = categoryFilter
    if (searchTerm) params.search = searchTerm
    complaintsAPI.list(params).then((res) => {
      setComplaints(res.data)
      setTotal(res.total)
    }).catch(() => {})
  }, [page, statusFilter, categoryFilter, searchTerm])

  const totalPages = Math.ceil(total / limit)

  return (
    <DashboardShell>
      <div className="page-container">
        <PageHeader
          eyebrow="03 — Complaint Center"
          title="Unified intake."
          description="Complaints from web, WhatsApp, voice, SMS, IVR, and QR code — all routed and triaged by AI in one queue."
          meta={`${total} total complaints`}
          action={
            <Link href="/complaints/new" className="btn-primary">
              <Plus size={14} /> File complaint
            </Link>
          }
        />

        {/* Filters */}
        <div className="flex items-center gap-3">
          {searchTerm && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-signal-muted border border-signal/20 rounded">
              <Search size={12} className="text-signal" />
              <span className="text-xs text-ash-800">&quot;{searchTerm}&quot;</span>
              <button onClick={() => { setSearchTerm(''); setPage(1) }} className="text-ash-500 hover:text-ash-800">
                <X size={12} />
              </button>
            </div>
          )}
          <div className="flex items-center gap-1.5 text-ash-600">
            <Filter size={14} />
            <span className="text-xs font-medium">Filter:</span>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
            className="input-field w-auto text-xs py-1.5"
          >
            <option value="">All statuses</option>
            <option value="submitted">Submitted</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="escalated">Escalated</option>
            <option value="closed">Closed</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setPage(1) }}
            className="input-field w-auto text-xs py-1.5"
          >
            <option value="">All categories</option>
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {/* Table */}
          <div className="col-span-2 card overflow-hidden">
            <table className="data-table">
              <thead className="px-4">
                <tr>
                  <th className="px-4">Complaint</th>
                  <th>Category</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Reported</th>
                </tr>
              </thead>
              <tbody className="px-4">
                {complaints.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelected(c)}
                    className={cn('cursor-pointer', selected?.id === c.id && 'bg-ink-700')}
                  >
                    <td className="px-4">
                      <p className="text-xs font-medium text-ash-800 max-w-[220px] truncate">{c.title}</p>
                      <p className="text-2xs text-ash-500 font-mono">{c.complaint_number}</p>
                    </td>
                    <td><CategoryBadge category={c.category} /></td>
                    <td><SeverityBadge severity={c.severity} /></td>
                    <td><StatusBadge status={c.status} /></td>
                    <td className="text-2xs text-ash-600">{timeAgo(c.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            <div className="flex items-center justify-between px-4 py-3 border-t border-ink-600">
              <span className="text-2xs text-ash-600">Page {page} of {totalPages || 1}</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn-ghost px-2 py-1 disabled:opacity-30"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="btn-ghost px-2 py-1 disabled:opacity-30"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Detail panel */}
          <div className="card p-5">
            {selected ? (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-2xs font-mono text-ash-500">{selected.complaint_number}</span>
                  <StatusBadge status={selected.status} />
                </div>
                <h3 className="text-sm font-bold text-ash-800 mb-2">{selected.title}</h3>
                <p className="text-xs text-ash-600 leading-relaxed mb-4">{selected.description}</p>

                <div className="space-y-2 mb-4">
                  <DetailRow label="Category" value={<CategoryBadge category={selected.category} />} />
                  <DetailRow label="Severity" value={<SeverityBadge severity={selected.severity} />} />
                  <DetailRow label="Channel" value={selected.intake_channel} />
                  <DetailRow label="AI Confidence" value={`${Math.round((selected.ai_category_confidence || 0) * 100)}%`} />
                  {selected.ai_duplicate_of && <DetailRow label="Duplicate" value={<span className="text-status-yellow font-bold">Flagged by AI</span>} />}
                  {selected.sla_breached && <DetailRow label="SLA" value={<span className="text-status-red font-bold">Breached</span>} />}
                </div>

                {selected.address && (
                  <div className="flex items-start gap-2 mb-4 p-2 bg-ink-700 rounded">
                    <MapPin size={12} className="text-ash-500 mt-0.5" />
                    <span className="text-2xs text-ash-600">{selected.address}</span>
                  </div>
                )}

                <div className="divider mb-3" />
                <p className="label-xs mb-2">Update status</p>
                <div className="grid grid-cols-2 gap-2">
                  {['assigned', 'in_progress', 'resolved', 'escalated'].map((s) => (
                    <button
                      key={s}
                      onClick={async () => {
                        const updated = await complaintsAPI.update(selected.id, { status: s })
                        setSelected(updated)
                        setComplaints((prev) => prev.map((c) => c.id === updated.id ? updated : c))
                      }}
                      className="btn-secondary text-2xs justify-center py-1.5"
                    >
                      {s.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full min-h-[300px] text-center">
                <p className="text-xs text-ash-600">Select a complaint to view details</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  )
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-2xs text-ash-600">{label}</span>
      <span className="text-2xs text-ash-800">{value}</span>
    </div>
  )
}

export default function ComplaintsPage() {
  return (
    <Suspense fallback={
      <DashboardShell>
        <div className="page-container flex items-center justify-center min-h-[300px]">
          <span className="text-xs text-ash-600">Loading complaints...</span>
        </div>
      </DashboardShell>
    }>
      <ComplaintsPageContent />
    </Suspense>
  )
}
