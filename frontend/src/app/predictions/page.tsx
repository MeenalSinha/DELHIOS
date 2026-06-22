'use client'

import { useEffect, useState } from 'react'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { PageHeader } from '@/components/ui/PageHeader'
import { predictionsAPI } from '@/lib/api'
import { CategoryBadge } from '@/components/ui/Badges'
import { TrendingUp, TrendingDown, Minus, AlertCircle, Radio, BookOpen } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function PredictionsPage() {
  const [predictions, setPredictions] = useState<any[]>([])
  const [highRisk, setHighRisk] = useState<any[]>([])

  useEffect(() => {
    predictionsAPI.list().then(setPredictions).catch(() => {})
    predictionsAPI.highRisk().then(setHighRisk).catch(() => {})
  }, [])

  const liveCount = predictions.filter((p) => p.model_version !== 'illustrative-seed').length

  return (
    <DashboardShell allowedRoles={["field_officer", "department_head", "cm_office", "admin"]}>
      <div className="page-container">
        <PageHeader
          eyebrow="04 — PRAHARI"
          title="Predictive engine."
          description="Linear trend regression computed live from each ward's actual complaint history — fully explainable (no black-box model), with honest confidence scores that reflect real data volume and fit quality."
          meta={`${liveCount} live forecasts · ${predictions.length - liveCount} illustrative`}
        />

        {/* Top alert banner */}
        {highRisk.length > 0 && (
          <div className="card-signal p-4 flex items-center gap-3">
            <AlertCircle size={18} className="text-signal flex-shrink-0" />
            <p className="text-xs text-ash-800">
              <span className="font-bold">{highRisk.length} high-probability alerts</span> require attention in the next 7 days. Highest risk: <span className="font-bold">{highRisk[0]?.ward_name}</span> at {Math.round(highRisk[0]?.probability * 100)}% probability.
            </p>
          </div>
        )}

        {/* Prediction cards grid */}
        <div className="grid grid-cols-3 gap-4">
          {predictions.slice(0, 24).map((p) => (
            <PredictionCard key={p.id} prediction={p} />
          ))}
          {predictions.length === 0 && (
            <p className="text-xs text-ash-600 col-span-3 text-center py-12">No active predictions. Run the PRAHARI engine or seed data.</p>
          )}
        </div>
      </div>
    </DashboardShell>
  )
}

function PredictionCard({ prediction: p }: { prediction: any }) {
  const probPercent = Math.round(p.probability * 100)
  const riskLevel = p.probability >= 0.75 ? 'high' : p.probability >= 0.5 ? 'medium' : 'low'
  const riskColors = {
    high: 'border-status-red/30 bg-status-red-muted',
    medium: 'border-status-yellow/30 bg-status-yellow-muted',
    low: 'border-ink-600 bg-ink-800',
  }
  const isLive = p.model_version !== 'illustrative-seed'

  const TrendIcon = p.trend_direction === 'increasing' ? TrendingUp : p.trend_direction === 'decreasing' ? TrendingDown : Minus

  return (
    <div className={cn('card p-4 border', riskColors[riskLevel])}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h4 className="text-sm font-bold text-ash-800">{p.ward_name}</h4>
            {isLive ? (
              <span className="flex items-center gap-0.5 text-2xs font-bold text-status-green">
                <Radio size={9} /> LIVE
              </span>
            ) : (
              <span className="flex items-center gap-0.5 text-2xs text-ash-500">
                <BookOpen size={9} /> Ref
              </span>
            )}
          </div>
          <CategoryBadge category={p.category} />
        </div>
        <div className="text-right">
          <div className={cn(
            'text-2xl font-black',
            riskLevel === 'high' ? 'text-status-red' : riskLevel === 'medium' ? 'text-status-yellow' : 'text-status-green'
          )}>
            {probPercent}%
          </div>
          <div className="text-2xs text-ash-500">probability</div>
        </div>
      </div>

      <p className="text-2xs text-ash-700 leading-relaxed mb-3">
        <span className="font-bold">{p.ward_name}</span> has a {probPercent}% probability of {p.category.replace('_', ' ')} issues within {Math.max(1, Math.round((new Date(p.prediction_date).getTime() - Date.now()) / 86400000))} days.
      </p>

      <div className="flex items-center justify-between text-2xs mb-3">
        <span className="flex items-center gap-1 text-ash-600">
          <TrendIcon size={11} /> {p.trend_direction}
        </span>
        <span className="text-ash-600">Confidence: {Math.round((p.confidence_score || 0) * 100)}%</span>
      </div>

      <div className="divider mb-3" />

      <p className="label-xs mb-1.5">{isLive ? 'Computed factors' : 'Recommended actions'}</p>
      <ul className="space-y-1">
        {(isLive ? p.key_factors : p.recommended_actions || []).slice(0, 2).map((item: string, i: number) => (
          <li key={i} className="text-2xs text-ash-700 flex gap-1.5">
            <span className="text-signal flex-shrink-0">→</span> {item}
          </li>
        ))}
      </ul>
    </div>
  )
}
