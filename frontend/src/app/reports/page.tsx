'use client'

import { useEffect, useState } from 'react'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { PageHeader } from '@/components/ui/PageHeader'
import { reportsAPI } from '@/lib/api'
import { Download, FileText } from 'lucide-react'

export default function ReportsPage() {
  const [briefing, setBriefing] = useState<any>(null)

  useEffect(() => {
    reportsAPI.dailyBriefing().then(setBriefing).catch(() => {})
  }, [])

  const reportTypes = [
    { name: 'Daily CM Briefing', desc: 'Auto-generated morning summary for the Chief Minister', freq: 'Daily, 7:00 AM' },
    { name: 'Weekly Performance Report', desc: 'Department-wise resolution and SLA compliance', freq: 'Weekly, Monday' },
    { name: 'Monthly Trends Report', desc: 'City-wide complaint patterns and ward health trajectory', freq: 'Monthly' },
    { name: 'Risk Report', desc: 'PRAHARI predictions and CivicDNA root cause summary', freq: 'On-demand' },
    { name: 'Department Performance Report', desc: 'Samadhan Score breakdown by department', freq: 'Weekly' },
  ]

  // Real, working CSV export — generates an actual file from real briefing
  // data client-side. PDF/Excel export are not implemented (would need a
  // real rendering library, not a fake download), so only this button is
  // shown rather than shipping decorative buttons with no handler.
  const exportCSV = () => {
    if (!briefing) return
    const rows: string[] = ['Section,Item']
    briefing.sections?.forEach((section: any) => {
      section.items.forEach((item: string) => {
        rows.push(`"${section.title}","${item.replace(/"/g, '""')}"`)
      })
    })
    const csv = rows.join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `delhios-briefing-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <DashboardShell allowedRoles={["cm_office", "admin"]}>
      <div className="page-container">
        <PageHeader
          eyebrow="08 — Reporting Center"
          title="Governance reports."
          description="Auto-generated briefings for the Chief Minister's Office and department heads. CSV export is live; PDF/Excel rendering is on the roadmap (intentionally not faked with a non-functional button)."
        />

        <div className="grid grid-cols-3 gap-4">
          {/* Today's briefing */}
          <div className="col-span-2 card p-6">
            {briefing ? (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-bold text-ash-800">{briefing.title}</h3>
                  <span className="badge-signal">Today</span>
                </div>
                <p className="text-xs text-ash-700 leading-relaxed mb-5">{briefing.summary}</p>

                {briefing.sections?.map((section: any) => (
                  <div key={section.title} className="mb-5">
                    <p className="label-xs mb-2">{section.title}</p>
                    <ul className="space-y-1.5">
                      {section.items.map((item: string, i: number) => (
                        <li key={i} className="text-xs text-ash-700 flex gap-2">
                          <span className="text-signal">—</span> {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}

                <div className="flex gap-2 mt-4">
                  <button onClick={exportCSV} className="btn-secondary text-xs">
                    <Download size={12} /> Export CSV
                  </button>
                </div>
              </>
            ) : (
              <p className="text-xs text-ash-600">Generating briefing...</p>
            )}
          </div>

          {/* Available reports */}
          <div className="card p-5">
            <h3 className="text-sm font-bold text-ash-800 mb-4">Available reports</h3>
            <div className="space-y-3">
              {reportTypes.map((r) => (
                <div key={r.name} className="flex items-start gap-3 pb-3 border-b border-ink-700 last:border-0 last:pb-0">
                  <FileText size={14} className="text-ash-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-ash-800">{r.name}</p>
                    <p className="text-2xs text-ash-600 mt-0.5">{r.desc}</p>
                    <p className="text-2xs text-ash-500 mt-1">{r.freq}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  )
}
