'use client'

import { useEffect, useState } from 'react'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { PageHeader } from '@/components/ui/PageHeader'
import { departmentsAPI } from '@/lib/api'
import { Chart } from '@/components/charts/Chart'
import { cn } from '@/lib/utils'

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<any[]>([])

  useEffect(() => {
    departmentsAPI.list().then(setDepartments).catch(() => {})
  }, [])

  const rankOption = {
    grid: { left: 100, right: 40, top: 10, bottom: 10 },
    xAxis: { type: 'value', max: 100, axisLabel: { color: '#6B6660', fontSize: 10 }, splitLine: { lineStyle: { color: '#1A1A1A' } } },
    yAxis: {
      type: 'category',
      data: [...departments].sort((a, b) => a.samadhan_score - b.samadhan_score).map((d) => d.code),
      axisLabel: { color: '#A09B92', fontSize: 11 },
    },
    series: [
      {
        type: 'bar',
        data: [...departments].sort((a, b) => a.samadhan_score - b.samadhan_score).map((d) => ({
          value: d.samadhan_score,
          itemStyle: { color: d.samadhan_score >= 80 ? '#22C55E' : d.samadhan_score >= 65 ? '#EAB308' : '#EF4444' }
        })),
        barWidth: 14,
      },
    ],
    tooltip: { trigger: 'axis', backgroundColor: '#1A1A1A', borderColor: '#2E2E2E', textStyle: { color: '#F2F0EB' } },
  }

  return (
    <DashboardShell allowedRoles={["department_head", "cm_office", "admin"]}>
      <div className="page-container">
        <PageHeader
          eyebrow="06 — Samadhan Score"
          title="Department performance."
          description="Scorecards ranking resolution speed, citizen satisfaction, SLA compliance, and escalation frequency across all 10 departments."
        />

        <div className="card p-5">
          <h3 className="text-sm font-bold text-ash-800 mb-4">Samadhan Score ranking</h3>
          <Chart option={rankOption} height={Math.max(280, departments.length * 32)} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          {[...departments].sort((a, b) => b.samadhan_score - a.samadhan_score).map((dept, i) => (
            <div key={dept.id} className="card p-5">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-2xs font-mono text-ash-500">#{i + 1}</span>
                    <h4 className="text-sm font-bold text-ash-800">{dept.name}</h4>
                  </div>
                  <p className="text-2xs text-ash-600">{dept.head_name} — {dept.code}</p>
                </div>
                <div className="text-right">
                  <div className={cn(
                    'text-2xl font-black',
                    dept.samadhan_score >= 80 ? 'text-status-green' : dept.samadhan_score >= 65 ? 'text-status-yellow' : 'text-status-red'
                  )}>
                    {dept.samadhan_score}
                  </div>
                  <div className="text-2xs text-ash-500">Samadhan Score</div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                <MetricBlock label="Resolution" value={`${Math.round(dept.resolution_rate * 100)}%`} />
                <MetricBlock label="Avg time" value={`${Math.round(dept.avg_resolution_hours)}h`} />
                <MetricBlock label="Satisfaction" value={`${dept.citizen_satisfaction}/5`} />
                <MetricBlock label="Active" value={dept.active_complaints} />
              </div>

              <div className="mt-4 pt-3 border-t border-ink-700">
                <div className="flex items-center justify-between text-2xs mb-1">
                  <span className="text-ash-600">SLA: {dept.sla_hours}h</span>
                  <span className="text-ash-600">{dept.total_resolved} resolved total</span>
                </div>
                <div className="w-full bg-ink-700 rounded-full h-1.5">
                  <div
                    className={cn('h-1.5 rounded-full', dept.resolution_rate >= 0.8 ? 'bg-status-green' : dept.resolution_rate >= 0.6 ? 'bg-status-yellow' : 'bg-status-red')}
                    style={{ width: `${dept.resolution_rate * 100}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  )
}

function MetricBlock({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <div className="text-sm font-bold text-ash-800">{value}</div>
      <div className="text-2xs text-ash-600">{label}</div>
    </div>
  )
}
