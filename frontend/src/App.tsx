import { useEffect, useMemo, useState } from 'react'
import ChinaMap from './components/ChinaMap'
import ProvincePanel from './components/ProvincePanel'
import {
  createVisit,
  errorMessage,
  listVisits,
  removeVisit,
  updateVisit,
} from './api'
import { formatMonth, shortProvince, sortVisits } from './format'
import { TOTAL_PROVINCES, type Visit, type VisitInput } from './types'
import './App.css'

type Status = 'loading' | 'ready' | 'error'

export default function App() {
  const [visits, setVisits] = useState<Visit[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [status, setStatus] = useState<Status>('loading')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    listVisits()
      .then((list) => {
        if (cancelled) return
        setVisits(sortVisits(list))
        setStatus('ready')
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError(errorMessage(err))
        setStatus('error')
      })

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const groups = useMemo(() => {
    const map = new Map<string, Visit[]>()
    for (const visit of visits) {
      const list = map.get(visit.province)
      if (list) {
        list.push(visit)
      } else {
        map.set(visit.province, [visit])
      }
    }
    return map
  }, [visits])

  const save = async (input: VisitInput, editing: Visit | null) => {
    setBusy(true)
    try {
      const saved = editing
        ? await updateVisit(editing.id, input)
        : await createVisit(input)
      setVisits((previous) =>
        sortVisits(
          editing
            ? previous.map((visit) => (visit.id === saved.id ? saved : visit))
            : [...previous, saved],
        ),
      )
    } finally {
      setBusy(false)
    }
  }

  const remove = async (visit: Visit) => {
    setBusy(true)
    try {
      await removeVisit(visit.id)
      setVisits((previous) => previous.filter((item) => item.id !== visit.id))
    } finally {
      setBusy(false)
    }
  }

  const selectedVisits = selected ? (groups.get(selected) ?? []) : []

  const retry = () => {
    setStatus('loading')
    setError('')
    setReloadKey((key) => key + 1)
  }

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>人生轨迹地图</h1>
          <p className="subtitle">点亮去过的省份，记下当时的故事。</p>
        </div>
        <p className="stats">
          <span>
            <strong>{groups.size}</strong> / {TOTAL_PROVINCES} 个省级行政区
          </span>
          <span>
            <strong>{visits.length}</strong> 条记录
          </span>
        </p>
      </header>

      {status === 'error' && (
        <div className="banner">
          <span>无法加载记录：{error}</span>
          <button type="button" onClick={retry}>
            重试
          </button>
        </div>
      )}

      <main className="layout">
        <section className="map-card">
          <ChinaMap
            visitsByProvince={groups}
            selected={selected}
            onSelect={setSelected}
          />
        </section>

        <aside className="panel-card">
          {selected ? (
            <ProvincePanel
              key={selected}
              province={selected}
              visits={selectedVisits}
              busy={busy}
              onSave={save}
              onDelete={remove}
            />
          ) : (
            <section className="overview">
              <h2>我的足迹</h2>
              {status === 'loading' ? (
                <p className="muted">加载中…</p>
              ) : status === 'error' ? (
                <p className="muted">记录加载失败，请点击上方「重试」。</p>
              ) : visits.length === 0 ? (
                <p className="muted">
                  还没有记录。点击地图上的省份，开始点亮你的第一站。
                </p>
              ) : (
                <>
                  <p className="muted">点击地图上的省份，查看或添加记录。</p>
                  <h3>最近到访</h3>
                  <ul className="recent">
                    {visits.slice(0, 5).map((visit) => (
                      <li key={visit.id}>
                        <button
                          type="button"
                          onClick={() => setSelected(visit.province)}
                        >
                          <span className="recent-place">{visit.place}</span>
                          <span className="recent-meta">
                            {shortProvince(visit.province)} ·{' '}
                            {formatMonth(visit.visitedMonth)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          )}
        </aside>
      </main>
    </div>
  )
}
