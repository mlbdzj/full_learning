import { useEffect, useRef, useState } from 'react'
import * as echarts from 'echarts/core'
import type { ECharts, EChartsCoreOption } from 'echarts/core'
import { ScatterChart } from 'echarts/charts'
import { GeoComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { errorMessage } from '../api'
import { shortProvince } from '../format'
import type { City, Visit } from '../types'

echarts.use([ScatterChart, GeoComponent, TooltipComponent, CanvasRenderer])

type ChinaGeoJson = {
  features: Array<{ properties: { name?: string } }>
}

export type CityPoint = {
  city: City
  count: number
}

type Props = {
  visitsByProvince: Map<string, Visit[]>
  cityPoints: CityPoint[]
  selectedProvince: string | null
  selectedCity: string | null
  onSelectProvince: (province: string) => void
  onSelectCity: (city: City) => void
}

function areaColor(count: number): string {
  if (count >= 4) return '#7c3aed'
  if (count >= 2) return '#a78bfa'
  if (count === 1) return '#c4b5fd'
  return '#eeecf3'
}

export default function ChinaMap({
  visitsByProvince,
  cityPoints,
  selectedProvince,
  selectedCity,
  onSelectProvince,
  onSelectCity,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<ECharts | null>(null)
  const callbacks = useRef({ onSelectProvince, onSelectCity })
  const [provinces, setProvinces] = useState<string[]>([])
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    callbacks.current = { onSelectProvince, onSelectCity }
  }, [onSelectCity, onSelectProvince])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const chart = echarts.init(container)
    chartRef.current = chart
    chart.on('click', (params) => {
      const data = (params as { data?: { city?: City } }).data
      if (data?.city) {
        callbacks.current.onSelectCity(data.city)
        return
      }
      if (typeof params.name === 'string' && params.name) {
        callbacks.current.onSelectProvince(params.name)
      }
    })

    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(container)

    return () => {
      observer.disconnect()
      chart.dispose()
      chartRef.current = null
    }
  }, [])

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

    const regions = provinces.map((name) => {
      const count = visitsByProvince.get(name)?.length ?? 0
      const active = name === selectedProvince
      return {
        name,
        itemStyle: {
          areaColor: areaColor(count),
          ...(active ? { borderColor: '#5b21b6', borderWidth: 2 } : {}),
        },
      }
    })

    const points = cityPoints.map(({ city, count }) => {
      const active = city.province === selectedProvince && city.name === selectedCity
      return {
        name: city.name,
        value: [city.lng, city.lat, count],
        city,
        ...(active
          ? {
              symbolSize: 16,
              itemStyle: {
                color: '#4c1d95',
                borderColor: '#ffffff',
                borderWidth: 2,
              },
            }
          : {}),
      }
    })

    const option: EChartsCoreOption = {
      tooltip: {
        trigger: 'item',
        formatter: (params: unknown) => {
          const item = params as {
            name?: string
            seriesType?: string
            data?: { value?: [number, number, number] }
          }
          if (!item.name) return ''
          if (item.seriesType === 'scatter') {
            const count = item.data?.value?.[2] ?? 0
            return `${item.name}<br/>${count} 条记录`
          }
          const count = visitsByProvince.get(item.name)?.length ?? 0
          return `${shortProvince(item.name)}<br/>${count > 0 ? `${count} 条记录` : '尚未点亮'}`
        },
      },
      geo: {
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
        regions,
      },
      series: [
        {
          type: 'scatter',
          coordinateSystem: 'geo',
          data: points,
          symbolSize: (value: unknown) => {
            const count = Array.isArray(value) ? Number(value[2]) : 1
            return Math.min(14, 6 + count * 2)
          },
          itemStyle: {
            color: '#7c3aed',
            borderColor: '#ffffff',
            borderWidth: 1,
            shadowBlur: 4,
            shadowColor: 'rgba(109, 40, 217, 0.45)',
          },
          emphasis: {
            scale: 1.6,
            label: {
              show: true,
              position: 'top',
              formatter: '{b}',
              fontSize: 12,
              color: '#4c1d95',
            },
          },
          z: 10,
        },
      ],
    }

    chart.setOption(option)
  }, [cityPoints, provinces, ready, selectedCity, selectedProvince, visitsByProvince])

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
