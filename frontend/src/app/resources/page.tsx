'use client'

import { useEffect, useState } from 'react'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { PageHeader } from '@/components/ui/PageHeader'
import { resourcesAPI } from '@/lib/api'
import { Chart } from '@/components/charts/Chart'
import { Truck, Users, Wrench } from 'lucide-react'

export default function ResourcesPage() {
  const [data, setData] = useState<any>(null)

  useEffect(() => {
    resourcesAPI.list().then(setData).catch(() => {})
  }, [])

  const departments = data?.departments || []

  const utilizationOption = {
    grid: { left: 60, right: 30, top: 20, bottom: 30 },
    xAxis: {
      type: 'category',
      data: departments.map((d: any) => d.name),
      axisLabel: { color: '#A09B92', fontSize: 11 },
      axisLine: { lineStyle: { color: '#2E2E2E' } },
    },
    yAxis: {
      type: 'value',
      max: 1,
      axisLabel: { color: '#6B6660', fontSize: 10, formatter: (v: number) => `${Math.round(v * 100)}%` },
      splitLine: { lineStyle: { color: '#1A1A1A' } },
    },
    series: [
      {
        type: 'bar',
        data: departments.map((d: any) => ({
          value: d.utilization,
          itemStyle: { color: d.utilization > 0.8 ? '#EF4444' : d.utilization > 0.6 ? '#EAB308' : '#22C55E' }
        })),
        barWidth: 36,
      },
    ],
    tooltip: { trigger: 'axis', backgroundColor: '#1A1A1A', borderColor: '#2E2E2E', textStyle: { color: '#F2F0EB' } },
  }

  return (
    <DashboardShell allowedRoles={["department_head", "cm_office", "admin"]}>
      <div className="page-container">
        <PageHeader
          eyebrow="07 — Resource Allocation"
          title="Fleet & personnel."
          description="Live deployment status across vehicles, field personnel, and equipment by department."
        />

        <div className="grid grid-cols-4 gap-4">
          {departments.map((dept: any) => (
            <div key={dept.name} className="card p-4">
              <h4 className="text-sm font-bold text-ash-800 mb-4">{dept.name}</h4>
              <div className="space-y-3">
                <ResourceRow icon={Truck} label="Vehicles" value={dept.vehicles} />
                <ResourceRow icon={Users} label="Personnel" value={dept.personnel} />
                <ResourceRow icon={Wrench} label="Equipment" value={dept.equipment_units} />
              </div>
              <div className="mt-3 pt-3 border-t border-ink-700">
                <div className="flex items-center justify-between text-2xs mb-1">
                  <span className="text-ash-600">Utilization</span>
                  <span className="text-ash-800 font-bold">{Math.round(dept.utilization * 100)}%</span>
                </div>
                <div className="w-full bg-ink-700 rounded-full h-1.5">
                  <div
                    className="h-1.5 rounded-full bg-signal"
                    style={{ width: `${dept.utilization * 100}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-bold text-ash-800 mb-4">Resource utilization by department</h3>
          <Chart option={utilizationOption} height={280} />
        </div>
      </div>
    </DashboardShell>
  )
}

function ResourceRow({ icon: Icon, label, value }: { icon: any; label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 text-ash-600">
        <Icon size={13} />
        <span className="text-xs">{label}</span>
      </div>
      <span className="text-sm font-bold text-ash-800">{value}</span>
    </div>
  )
}
