'use client'

import { useEffect, useState } from 'react'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { PageHeader } from '@/components/ui/PageHeader'
import { DrishtiMap } from '@/components/map/DrishtiMap'
import { wardsAPI, complaintsAPI } from '@/lib/api'
import { RiskBadge } from '@/components/ui/Badges'
import { cn } from '@/lib/utils'

const CATEGORY_FILTERS = ['all', 'water', 'roads', 'electricity', 'sanitation', 'drainage', 'traffic']
const LAYER_OPTIONS = [
  { id: 'hotspots', label: 'Complaint hotspots' },
  { id: 'wards', label: 'Ward boundaries' },
  { id: 'risk', label: 'Risk zones' },
]

export default function MapPage() {
  const [wardData, setWardData] = useState<any>(null)
  const [complaintData, setComplaintData] = useState<any>(null)
  const [selectedWard, setSelectedWard] = useState<any>(null)
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [activeLayers, setActiveLayers] = useState(['hotspots', 'wards'])

  useEffect(() => {
    wardsAPI.mapData().then(setWardData).catch(() => {})
  }, [])

  useEffect(() => {
    const params = categoryFilter !== 'all' ? { category: categoryFilter, days: 30 } : { days: 30 }
    complaintsAPI.mapData(params).then(setComplaintData).catch(() => {})
  }, [categoryFilter])

  const toggleLayer = (id: string) => {
    setActiveLayers((prev) => prev.includes(id) ? prev.filter((l) => l !== id) : [...prev, id])
  }

  return (
    <DashboardShell>
      <div className="page-container">
        <PageHeader
          eyebrow="02 — DRISHTI"
          title="Live Delhi map."
          description="GIS spatial intelligence across 50 wards. Hotspots pulse in real time as complaints are reported."
        />

        <div className="grid grid-cols-4 gap-4">
          {/* Map controls sidebar */}
          <div className="space-y-4">
            <div className="card p-4">
              <h3 className="label-xs mb-3">Map layers</h3>
              <div className="space-y-2">
                {LAYER_OPTIONS.map((layer) => (
                  <label key={layer.id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeLayers.includes(layer.id)}
                      onChange={() => toggleLayer(layer.id)}
                      className="accent-signal"
                    />
                    <span className="text-xs text-ash-700">{layer.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="card p-4">
              <h3 className="label-xs mb-3">Filter by category</h3>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORY_FILTERS.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={cn(
                      'px-2.5 py-1 text-2xs font-medium rounded capitalize transition-colors',
                      categoryFilter === cat ? 'bg-signal text-ink' : 'bg-ink-700 text-ash-600 hover:text-ash-800'
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="card p-4">
              <h3 className="label-xs mb-3">Legend</h3>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-ash-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-status-red" /> Critical risk ward
                </div>
                <div className="flex items-center gap-2 text-xs text-ash-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-status-yellow" /> Watch ward
                </div>
                <div className="flex items-center gap-2 text-xs text-ash-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-status-green" /> Healthy ward
                </div>
                <div className="divider my-2" />
                <div className="flex items-center gap-2 text-xs text-ash-700">
                  <span className="w-2 h-2 rounded-full bg-status-red" /> Critical complaint
                </div>
                <div className="flex items-center gap-2 text-xs text-ash-700">
                  <span className="w-2 h-2 rounded-full bg-status-orange" /> High severity
                </div>
              </div>
            </div>

            {selectedWard && (
              <div className="card p-4">
                <h3 className="label-xs mb-2">{selectedWard.name || 'Selected'}</h3>
                {selectedWard.district && (
                  <>
                    <p className="text-2xs text-ash-600 mb-3">{selectedWard.district}</p>
                    <div className="space-y-1.5">
                      <ScoreRow label="Health" value={selectedWard.health_score} />
                      <ScoreRow label="Water" value={selectedWard.water_score} />
                      <ScoreRow label="Roads" value={selectedWard.roads_score} />
                      <ScoreRow label="Electricity" value={selectedWard.electricity_score} />
                    </div>
                    <div className="mt-3">
                      <RiskBadge risk={selectedWard.risk_level} />
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Map */}
          <div className="col-span-3">
            <DrishtiMap
              wardData={activeLayers.includes('wards') ? wardData : null}
              complaintData={activeLayers.includes('hotspots') ? complaintData : null}
              onWardClick={setSelectedWard}
              height="calc(100vh - 240px)"
            />
          </div>
        </div>
      </div>
    </DashboardShell>
  )
}

function ScoreRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between text-2xs">
      <span className="text-ash-600">{label}</span>
      <span className="font-mono text-ash-800">{value?.toFixed(1)}</span>
    </div>
  )
}
