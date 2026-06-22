'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { PageHeader } from '@/components/ui/PageHeader'
import { rootCauseAPI } from '@/lib/api'
import { Chart } from '@/components/charts/Chart'
import { GitBranch, Radio, BookOpen } from 'lucide-react'

export default function RootCausePage() {
  const [chains, setChains] = useState<any[]>([])
  const [selected, setSelected] = useState<any>(null)

  useEffect(() => {
    rootCauseAPI.list().then((data) => {
      setChains(data)
      if (data.length > 0) setSelected(data[0])
    }).catch(() => {})
  }, [])

  const liveCount = chains.filter((c) => c.detection_method !== 'illustrative_seed').length

  const graphOption = selected ? {
    tooltip: {},
    series: [
      {
        type: 'graph',
        layout: 'force',
        force: { repulsion: 200, edgeLength: 100 },
        roam: true,
        label: { show: true, color: '#F2F0EB', fontSize: 10, position: 'bottom' },
        symbolSize: 36,
        itemStyle: { color: '#CCFF00' },
        lineStyle: { color: '#3A3A3A', width: 2, curveness: 0.1 },
        edgeSymbol: ['none', 'arrow'],
        edgeSymbolSize: 8,
        data: selected.dependency_graph.nodes.map((n: any) => ({
          id: n.id,
          name: n.label.length > 30 ? n.label.slice(0, 30) + '...' : n.label,
          symbolSize: 24 + n.confidence * 24,
          itemStyle: { color: n.confidence > 0.85 ? '#EF4444' : '#CCFF00' },
        })),
        links: selected.dependency_graph.edges.map((e: any) => ({ source: e.from, target: e.to })),
      },
    ],
  } : {}

  return (
    <DashboardShell allowedRoles={["field_officer", "department_head", "cm_office", "admin"]}>
      <div className="page-container">
        <PageHeader
          eyebrow="05 — CivicDNA"
          title="Root cause engine."
          description="A rule-based correlation engine scans live complaints for spatial-temporal-categorical clustering using an explicit, inspectable category-coupling model — every chain below is traceable to real complaint records, not a black box."
          meta={`${liveCount} live-detected · ${chains.length - liveCount} illustrative`}
        />

        <div className="grid grid-cols-3 gap-4">
          {/* List */}
          <div className="space-y-3">
            {chains.map((rc) => {
              const isLive = rc.detection_method !== 'illustrative_seed'
              return (
                <button
                  key={rc.id}
                  onClick={() => setSelected(rc)}
                  className={`card p-4 w-full text-left transition-colors ${selected?.id === rc.id ? 'border-signal/40 bg-ink-700' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-start gap-2">
                      <GitBranch size={14} className="text-signal mt-0.5 flex-shrink-0" />
                      <h4 className="text-xs font-bold text-ash-800 leading-snug">{rc.title}</h4>
                    </div>
                    {isLive ? (
                      <span className="flex items-center gap-1 text-2xs font-bold text-status-green flex-shrink-0">
                        <Radio size={10} /> LIVE
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-2xs font-medium text-ash-500 flex-shrink-0">
                        <BookOpen size={10} /> Reference
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="badge-signal">{Math.round(rc.confidence * 100)}% confidence</span>
                    <span className="text-2xs text-ash-600">Impact: {rc.estimated_impact_score}/100</span>
                  </div>
                </button>
              )
            })}
            {chains.length === 0 && <p className="text-xs text-ash-600 py-8 text-center">No active root cause chains detected.</p>}
          </div>

          {/* Detail */}
          <div className="col-span-2 space-y-4">
            {selected && (
              <>
                <div className="card p-5">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-base font-bold text-ash-800">{selected.title}</h3>
                    {selected.detection_method !== 'illustrative_seed' ? (
                      <span className="flex items-center gap-1.5 text-2xs font-bold text-status-green px-2 py-1 bg-status-green-muted rounded border border-status-green/20">
                        <Radio size={11} /> Live correlation detection
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-2xs font-medium text-ash-500 px-2 py-1 bg-ink-700 rounded">
                        <BookOpen size={11} /> Illustrative reference example
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ash-700 leading-relaxed mb-4">{selected.root_cause}</p>

                  <div className="flex flex-wrap gap-2 mb-4">
                    {selected.affected_categories.map((cat: string) => (
                      <span key={cat} className="badge-blue capitalize">{cat.replace('_', ' ')}</span>
                    ))}
                  </div>

                  <div className="divider mb-4" />

                  <p className="label-xs mb-2">Recommended intervention</p>
                  <p className="text-xs text-ash-700 leading-relaxed bg-ink-700 p-3 rounded">
                    {selected.recommended_intervention}
                  </p>
                </div>

                {/* Dependency graph */}
                <div className="card p-5">
                  <h3 className="text-sm font-bold text-ash-800 mb-1">Dependency graph</h3>
                  <p className="text-2xs text-ash-600 mb-2">Causal chain — node size reflects confidence score</p>
                  <Chart option={graphOption} height={320} />
                </div>

                {/* Evidence chain */}
                <div className="card p-5">
                  <h3 className="text-sm font-bold text-ash-800 mb-4">Evidence chain</h3>
                  <div className="space-y-0">
                    {selected.evidence_chain.map((ev: any, i: number) => (
                      <div key={i} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div className="w-6 h-6 rounded-full bg-signal text-ink text-2xs font-bold flex items-center justify-center flex-shrink-0">
                            {ev.step}
                          </div>
                          {i < selected.evidence_chain.length - 1 && <div className="w-px flex-1 bg-ink-600 my-1" />}
                        </div>
                        <div className="pb-4">
                          <p className="text-xs text-ash-800">{ev.event}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <p className="text-2xs text-ash-600">{ev.ward} — {Math.round(ev.confidence * 100)}% confidence</p>
                            {ev.complaint_number && (
                              <Link href="/complaints" className="text-2xs text-signal hover:underline font-mono">
                                {ev.complaint_number}
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  )
}
