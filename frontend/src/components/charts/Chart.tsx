'use client'

import ReactECharts from 'echarts-for-react'

interface ChartProps {
  option: Record<string, any>
  height?: number
  className?: string
}

const baseTheme = {
  textStyle: { fontFamily: 'inherit', color: '#A09B92' },
  backgroundColor: 'transparent',
}

export function Chart({ option, height = 280, className }: ChartProps) {
  const merged = { ...baseTheme, ...option }
  return (
    <ReactECharts
      option={merged}
      style={{ height: `${height}px`, width: '100%' }}
      className={className}
      opts={{ renderer: 'svg' }}
    />
  )
}
