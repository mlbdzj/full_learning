import { useEffect, useRef, useState } from 'react'
import * as echarts from 'echarts/core'
import type { ECharts, EChartsCoreOption } from 'echarts/core'
import { MapChart } from 'echarts/charts'
import { TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { errorMessage } from '../api'
import { shortProvince } from '../format'
import type { Visit } from '../types'

echarts.use([MapChart, TooltipComponent, CanvasRenderer])

type ChinaGeoJson = {
  features: Array<{ properties: { name?: string } }>
}

type Props = {
  visitsByProvince: Map<string, Visit[]>
  selected: string | null
  onSelect: (province: string) => void
}

function areaColor(count: number): string {
  if (count >= 4) return '#7c3aed'
  if (count >= 2) return '#a78bfa'
  if (count === 1) return '#c4b5fd'
  return '#eeecf3'
}

export default function ChinaMap({ visitsByProvince, selected, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<ECharts | null>(null)
  const [provinces, setProvinces] = useState<string[]>([])
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const chart = echarts.init(container)
    chartRef.current = chart
    chart.on('click', (params) => {
      if (typeof params.name === 'string' && params.name) onSelect(params.name)
    })

    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(container)

    return () => {
      observer.disconnect()
      chart.dispose()
      chartRef.current = null
    }
  }, [onSelect])

  useEffect(() => {
    let cancelled = false

    fetch('/china.json')
      .then((response) => {
        if (!response.ok) throw new Error(`地图数据加载失败（${response.status}）`)
        return response.json() as Promise<ChinaGeoJson>
      })
      .then((geo) => {
        if (cancelled) return
        echarts.registerMap(
          'china',
          geo as unknown as Parameters<typeof echarts.registerMap>[1],
        )
        setProvinces(
          geo.features
            .map((feature) => feature.properties.name)
            .filter((name): name is string => Boolean(name)),
        )
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(errorMessage(err))
      })

    return () => {
      cancelled = true
    }
  }, [attempt])

  const ready = provinces.length > 0

  useEffect(() => {
    const chart = chartRef.current
    if (!chart || !ready) return

    const data = provinces.map((name) => {
      const count = visitsByProvince.get(name)?.length ?? 0
      return {
        name,
        value: count,
        itemStyle: {
          areaColor: areaColor(count),
          ...(name === selected
            ? { borderColor: '#5b21b6', borderWidth: 2 }
            : {}),
        },
      }
    })

    const option: EChartsCoreOption = {
      tooltip: {
        trigger: 'item',
        formatter: (params: unknown) => {
          const { name, value } = params as { name?: string; value?: number }
          if (!name) return ''
          const count = typeof value === 'number' ? value : 0
          return `${shortProvince(name)}<br/>${count > 0 ? `${count} 条记录` : '尚未点亮'}`
        },
      },
      series: [
        {
          type: 'map',
          map: 'china',
          roam: true,
          scaleLimit: { min: 0.8, max: 6 },
          selectedMode: false,
          layoutCenter: ['50%', '50%'],
          layoutSize: '100%',
          label: { show: false },
          itemStyle: {
            areaColor: '#eeecf3',
            borderColor: '#ffffff',
            borderWidth: 1,
          },
          emphasis: {
            label: {
              show: true,
              color: '#4c1d95',
              fontSize: 12,
              formatter: (params: { name?: string }) =>
                params.name ? shortProvince(params.name) : '',
            },
            itemStyle: { areaColor: '#ddd6fe' },
          },
          data,
        },
      ],
    }

    chart.setOption(option)
  }, [provinces, ready, selected, visitsByProvince])

  const reload = () => {
    setError('')
    setAttempt((value) => value + 1)
  }

  return (
    <div className="china-map-wrap">
      <div className="china-map" ref={containerRef} />
      {!ready && !error && <p className="map-state">地图加载中…</p>}
      {error && (
        <div className="map-state map-error">
          <p>{error}</p>
          <button type="button" onClick={reload}>
            重新加载
          </button>
        </div>
      )}
    </div>
  )
}
