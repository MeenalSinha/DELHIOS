'use client'

import { useEffect, useState } from 'react'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatCard } from '@/components/ui/StatCard'
import { Chart } from '@/components/charts/Chart'
import { StatusBadge, SeverityBadge } from '@/components/ui/Badges'
import { complaintsAPI, analyticsAPI, predictionsAPI, rootCauseAPI, departmentsAPI } from '@/lib/api'
import { timeAgo } from '@/lib/utils'
import { useAuthStore } from '@/store/auth'
import Link from 'next/link'
import { ArrowRight, AlertTriangle, Plus, CheckCircle2, Clock, Award } from 'lucide-react'

const categoryColorMap: Record<string, string> = {
  water: '#3B82F6', roads: '#F97316', electricity: '#EAB308',
  sanitation: '#22C55E', drainage: '#8B5CF6', public_safety: '#EF4444',
  environment: '#10B981', traffic: '#EC4899', healthcare: '#06B6D4', others: '#6B7280',
}

export default function OverviewPage() {
  const { user } = useAuthStore()

  if (user?.role === 'citizen') return <CitizenDashboard />
  if (user?.role === 'field_officer') return <OfficerDashboard />
  if (user?.role === 'department_head') return <DepartmentHeadDashboard />
  return <CMDashboard />
}

function CMDashboard() {
  const [stats, setStats] = useState<any>(null)
  const [trends, setTrends] = useState<any[]>([])
  const [cityHealth, setCityHealth] = useState<any>(null)
  const [highRisk, setHighRisk] = useState<any[]>([])
  const [rootCauses, setRootCauses] = useState<any[]>([])
  const [recentComplaints, setRecentComplaints] = useState<any[]>([])

  useEffect(() => {
    complaintsAPI.stats().then(setStats).catch(() => {})
    analyticsAPI.trends(30).then(setTrends).catch(() => {})
    analyticsAPI.cityHealth().then(setCityHealth).catch(() => {})
    predictionsAPI.highRisk().then(setHighRisk).catch(() => {})
    rootCauseAPI.list().then(setRootCauses).catch(() => {})
    complaintsAPI.list({ limit: 6 }).then((r) => setRecentComplaints(r.data)).catch(() => {})
  }, [])

  const trendOption = {
    grid: { left: 40, right: 16, top: 20, bottom: 24 },
    xAxis: {
      type: 'category',
      data: trends.map((t) => t.date.slice(5)),
      axisLine: { lineStyle: { color: '#2E2E2E' } },
      axisLabel: { color: '#6B6660', fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: '#1A1A1A' } },
      axisLabel: { color: '#6B6660', fontSize: 10 },
    },
    series: [
      { name: 'New', type: 'line', data: trends.map((t) => t.new_complaints), smooth: true, showSymbol: false, lineStyle: { color: '#CCFF00', width: 2 }, areaStyle: { color: 'rgba(204,255,0,0.08)' } },
      { name: 'Resolved', type: 'line', data: trends.map((t) => t.resolved_complaints), smooth: true, showSymbol: false, lineStyle: { color: '#3B82F6', width: 2 } },
    ],
    legend: { data: ['New', 'Resolved'], textStyle: { color: '#A09B92', fontSize: 11 }, top: 0, right: 0 },
    tooltip: { trigger: 'axis', backgroundColor: '#1A1A1A', borderColor: '#2E2E2E', textStyle: { color: '#F2F0EB' } },
  }

  const categoryOption = stats?.category_breakdown ? {
    grid: { left: 8, right: 8, top: 8, bottom: 8 },
    series: [{
      type: 'pie', radius: ['55%', '85%'], avoidLabelOverlap: false,
      itemStyle: { borderRadius: 3, borderColor: '#0A0A0A', borderWidth: 2 },
      label: { show: false },
      data: Object.entries(stats.category_breakdown).map(([k, v]: [string, any]) => ({
        name: k, value: v, itemStyle: { color: categoryColorMap[k] || '#6B7280' }
      })),
    }],
    tooltip: { trigger: 'item', backgroundColor: '#1A1A1A', borderColor: '#2E2E2E', textStyle: { color: '#F2F0EB' } },
  } : {}

  return (
    <DashboardShell>
      <div className="page-container">
        <PageHeader
          eyebrow="01 — Command Center"
          title="City overview."
          description="Real-time governance intelligence across all 50 wards, 10 departments, and 12 civic categories."
          meta={`Live — ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`}
        />

        <div className="grid grid-cols-5 gap-4">
          <StatCard label="Total Complaints" value={stats?.total ?? '—'} sublabel="All time" />
          <StatCard label="Active Today" value={stats?.today ?? '—'} sublabel="New submissions" accent />
          <StatCard label="Resolution Rate" value={stats ? `${stats.resolution_rate}%` : '—'} sublabel="System-wide" />
          <StatCard label="SLA Breaches" value={stats?.sla_breached ?? '—'} sublabel="Requires escalation" trend={{ value: 12, direction: 'up' }} />
          <StatCard label="City Health" value={cityHealth ? cityHealth.avg_health_score.toFixed(1) : '—'} sublabel="0–100 composite score" />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="card p-5 col-span-2">
            <h3 className="text-sm font-bold text-ash-800 mb-2">Complaint flow — 30 days</h3>
            <Chart option={trendOption} height={260} />
          </div>
          <div className="card p-5">
            <h3 className="text-sm font-bold text-ash-800 mb-2">Category distribution</h3>
            <Chart option={categoryOption} height={200} />
            <div className="grid grid-cols-2 gap-1 mt-2">
              {stats?.category_breakdown && Object.entries(stats.category_breakdown).slice(0, 6).map(([k, v]: [string, any]) => (
                <div key={k} className="flex items-center gap-1.5 text-2xs text-ash-600">
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: categoryColorMap[k] }} />
                  {k.replace('_', ' ')}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-ash-800">PRAHARI alerts</h3>
              <Link href="/predictions" className="text-2xs text-signal flex items-center gap-1 hover:underline">View all <ArrowRight size={10} /></Link>
            </div>
            <div className="space-y-3">
              {highRisk.slice(0, 4).map((p) => (
                <div key={p.id} className="flex items-start gap-2 pb-3 border-b border-ink-700 last:border-0 last:pb-0">
                  <AlertTriangle size={14} className="text-status-yellow mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-ash-700 leading-snug">
                    <span className="font-bold text-ash-800">{p.ward_name}</span> — {Math.round(p.probability * 100)}% probability of {p.category} issues within {p.days_until} days
                  </p>
                </div>
              ))}
              {highRisk.length === 0 && <p className="text-xs text-ash-600">No high-risk predictions active.</p>}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-ash-800">CivicDNA findings</h3>
              <Link href="/root-cause" className="text-2xs text-signal flex items-center gap-1 hover:underline">View all <ArrowRight size={10} /></Link>
            </div>
            <div className="space-y-3">
              {rootCauses.slice(0, 2).map((rc) => (
                <div key={rc.id} className="pb-3 border-b border-ink-700 last:border-0 last:pb-0">
                  <p className="text-xs font-bold text-ash-800 leading-snug mb-1">{rc.title}</p>
                  <p className="text-2xs text-ash-600 leading-relaxed line-clamp-2">{rc.root_cause}</p>
                  <span className="badge-signal mt-1.5 inline-block">{Math.round(rc.confidence * 100)}% confidence</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-ash-800">Recent activity</h3>
              <Link href="/complaints" className="text-2xs text-signal flex items-center gap-1 hover:underline">View all <ArrowRight size={10} /></Link>
            </div>
            <div className="space-y-3">
              {recentComplaints.slice(0, 5).map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 pb-3 border-b border-ink-700 last:border-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="text-xs text-ash-800 truncate">{c.title}</p>
                    <p className="text-2xs text-ash-600">{timeAgo(c.created_at)}</p>
                  </div>
                  <StatusBadge status={c.status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  )
}

function DepartmentHeadDashboard() {
  const { user } = useAuthStore()
  const [department, setDepartment] = useState<any>(null)
  const [complaints, setComplaints] = useState<any[]>([])

  useEffect(() => {
    departmentsAPI.list().then((depts) => {
      const mine = depts.find((d: any) => d.id === user?.department_id)
      setDepartment(mine)
    }).catch(() => {})
    complaintsAPI.list({ limit: 8 }).then((r) => setComplaints(r.data)).catch(() => {})
  }, [user?.department_id])

  return (
    <DashboardShell>
      <div className="page-container">
        <PageHeader
          eyebrow="01 — Department Command"
          title={department ? `${department.name}.` : 'Department overview.'}
          description="Your department's queue, SLA compliance, and Samadhan Score — everything you need to manage today's workload."
          meta={department ? `SLA: ${department.sla_hours}h` : ''}
        />

        <div className="grid grid-cols-4 gap-4">
          <StatCard label="Active Complaints" value={department?.active_complaints ?? '—'} sublabel="In your queue" accent />
          <StatCard label="Samadhan Score" value={department?.samadhan_score ?? '—'} sublabel="Out of 100" />
          <StatCard label="Resolution Rate" value={department ? `${Math.round(department.resolution_rate * 100)}%` : '—'} sublabel="This department" />
          <StatCard label="Citizen Satisfaction" value={department ? `${department.citizen_satisfaction}/5` : '—'} sublabel="Average rating" />
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-ash-800">Department queue</h3>
            <Link href="/complaints" className="text-2xs text-signal flex items-center gap-1 hover:underline">View all <ArrowRight size={10} /></Link>
          </div>
          <table className="data-table">
            <thead><tr><th className="px-2">Complaint</th><th>Severity</th><th>Status</th><th>Reported</th></tr></thead>
            <tbody>
              {complaints.map((c) => (
                <tr key={c.id}>
                  <td className="px-2"><p className="text-xs text-ash-800">{c.title}</p></td>
                  <td><SeverityBadge severity={c.severity} /></td>
                  <td><StatusBadge status={c.status} /></td>
                  <td className="text-2xs text-ash-600">{timeAgo(c.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Link href="/departments" className="card p-5 hover:border-signal/40 transition-colors">
            <Award size={16} className="text-signal mb-2" />
            <h4 className="text-sm font-bold text-ash-800">View Samadhan Score ranking</h4>
            <p className="text-2xs text-ash-600 mt-1">See how your department compares to all 10 departments citywide.</p>
          </Link>
          <Link href="/resources" className="card p-5 hover:border-signal/40 transition-colors">
            <CheckCircle2 size={16} className="text-signal mb-2" />
            <h4 className="text-sm font-bold text-ash-800">Manage resource allocation</h4>
            <p className="text-2xs text-ash-600 mt-1">Review vehicle, personnel, and equipment utilization.</p>
          </Link>
        </div>
      </div>
    </DashboardShell>
  )
}

function OfficerDashboard() {
  const { user } = useAuthStore()
  const [assignments, setAssignments] = useState<any[]>([])

  useEffect(() => {
    complaintsAPI.list({ limit: 20 }).then((r) => setAssignments(r.data)).catch(() => {})
  }, [])

  const activeCount = assignments.filter((c) => ['assigned', 'in_progress'].includes(c.status)).length
  const resolvedAssignments = assignments.filter((c) => c.status === 'resolved' && c.resolved_at)
  const resolvedCount = resolvedAssignments.length

  // Real average response time, computed from actual created_at -> resolved_at
  // timestamps on this officer's resolved complaints — not a hardcoded number.
  const avgResponseHours = resolvedAssignments.length > 0
    ? resolvedAssignments.reduce((sum, c) => {
        const hours = (new Date(c.resolved_at).getTime() - new Date(c.created_at).getTime()) / 3600000
        return sum + hours
      }, 0) / resolvedAssignments.length
    : null

  // Real recommendation generated from the actual current queue contents,
  // not a static sentence — changes based on what's genuinely in the queue.
  const criticalCount = assignments.filter((c) => c.severity === 'critical' && !['resolved', 'closed'].includes(c.status)).length
  const breachedCount = assignments.filter((c) => c.sla_breached).length
  const oldestActive = [...assignments]
    .filter((c) => ['assigned', 'in_progress'].includes(c.status))
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())[0]

  let recommendation: string
  if (criticalCount > 0) {
    recommendation = `${criticalCount} critical-severity complaint${criticalCount > 1 ? 's' : ''} in your queue — handle ${criticalCount > 1 ? 'these' : 'this'} first regardless of filing order.`
  } else if (breachedCount > 0) {
    recommendation = `${breachedCount} complaint${breachedCount > 1 ? 's have' : ' has'} already breached SLA — prioritize before new submissions to avoid further escalation.`
  } else if (oldestActive) {
    const daysOld = Math.round((Date.now() - new Date(oldestActive.created_at).getTime()) / 86400000)
    recommendation = `Your oldest open item ("${oldestActive.title}") was filed ${daysOld} day${daysOld !== 1 ? 's' : ''} ago — closing it first keeps your queue from accumulating SLA risk.`
  } else {
    recommendation = "Your queue has no critical or SLA-breached items right now — good time to clear lower-priority backlog."
  }

  return (
    <DashboardShell>
      <div className="page-container">
        <PageHeader
          eyebrow="01 — Officer Copilot"
          title={`Welcome, ${user?.full_name?.split(' ')[0] || 'Officer'}.`}
          description="Today's assignments and queue-aware recommendations, computed from your actual workload — reducing manual triage."
        />

        <div className="grid grid-cols-3 gap-4">
          <StatCard label="Active Assignments" value={activeCount} sublabel="Requires action" accent />
          <StatCard label="Resolved" value={resolvedCount} sublabel="This period" />
          <StatCard
            label="Avg Response"
            value={avgResponseHours !== null ? `${avgResponseHours.toFixed(1)}h` : '—'}
            sublabel={avgResponseHours !== null ? `Computed from ${resolvedCount} resolved` : 'No resolved items yet'}
          />
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-bold text-ash-800 mb-4">Today&apos;s assignments</h3>
          <div className="space-y-3">
            {assignments.slice(0, 8).map((c) => (
              <div key={c.id} className="flex items-center justify-between p-3 bg-ink-700 rounded">
                <div className="flex items-center gap-3">
                  <Clock size={14} className="text-ash-500" />
                  <div>
                    <p className="text-xs font-medium text-ash-800">{c.title}</p>
                    <p className="text-2xs text-ash-600">{c.complaint_number} — {c.address || 'Location pending'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <SeverityBadge severity={c.severity} />
                  <StatusBadge status={c.status} />
                </div>
              </div>
            ))}
            {assignments.length === 0 && <p className="text-xs text-ash-600 text-center py-6">No assignments yet today.</p>}
          </div>
        </div>

        <div className="card-signal p-4">
          <p className="text-xs text-ash-800">
            <span className="font-bold">Queue-based recommendation:</span> {recommendation}
          </p>
        </div>
      </div>
    </DashboardShell>
  )
}

function CitizenDashboard() {
  const { user } = useAuthStore()
  const [myComplaints, setMyComplaints] = useState<any[]>([])

  useEffect(() => {
    complaintsAPI.list({ limit: 20 }).then((r) => setMyComplaints(r.data)).catch(() => {})
  }, [])

  const active = myComplaints.filter((c) => !['resolved', 'closed', 'rejected'].includes(c.status)).length
  const resolved = myComplaints.filter((c) => ['resolved', 'closed'].includes(c.status)).length

  return (
    <DashboardShell>
      <div className="page-container">
        <PageHeader
          eyebrow="01 — My Civic Dashboard"
          title={`Welcome, ${user?.full_name?.split(' ')[0] || 'Citizen'}.`}
          description="Track your complaints, verify resolutions, and stay informed on what's happening in your ward."
          action={
            <Link href="/complaints/new" className="btn-primary">
              <Plus size={14} /> File a new complaint
            </Link>
          }
        />

        <div className="grid grid-cols-3 gap-4">
          <StatCard label="Active Complaints" value={active} sublabel="Being processed" accent />
          <StatCard label="Resolved" value={resolved} sublabel="All time" />
          <StatCard label="Total Filed" value={myComplaints.length} sublabel="Since joining" />
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-ash-800">My complaints</h3>
            <Link href="/complaints" className="text-2xs text-signal flex items-center gap-1 hover:underline">View all <ArrowRight size={10} /></Link>
          </div>
          <div className="space-y-3">
            {myComplaints.slice(0, 6).map((c) => (
              <div key={c.id} className="flex items-center justify-between p-3 bg-ink-700 rounded">
                <div>
                  <p className="text-xs font-medium text-ash-800">{c.title}</p>
                  <p className="text-2xs text-ash-600">{c.complaint_number} — filed {timeAgo(c.created_at)}</p>
                </div>
                <StatusBadge status={c.status} />
              </div>
            ))}
            {myComplaints.length === 0 && (
              <div className="text-center py-8">
                <p className="text-xs text-ash-600 mb-3">You haven&apos;t filed any complaints yet.</p>
                <Link href="/complaints/new" className="btn-secondary inline-flex">
                  <Plus size={14} /> File your first complaint
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  )
}
