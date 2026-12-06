import { useState } from 'react'
import type { City, Visit, VisitInput } from '../types'
import { formatMonth, shortCity, shortProvince, stars } from '../format'
import VisitForm from './VisitForm'

type Props = {
  province: string
  city: string | null
  visits: Visit[]
  cities: City[]
  busy: boolean
  onSave: (input: VisitInput, editing: Visit | null) => Promise<void>
  onDelete: (visit: Visit) => Promise<void>
  onSelectCity: (city: string | null) => void
  onBack: () => void
}

export default function ProvincePanel({
  province,
  city,
  visits,
  cities,
  busy,
  onSave,
  onDelete,
  onSelectCity,
  onBack,
}: Props) {
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Visit | null>(null)
  const [error, setError] = useState('')

  const closeForm = () => {
    setShowForm(false)
    setEditing(null)
  }

  const save = async (input: VisitInput) => {
    setError('')
    await onSave(input, editing)
    closeForm()
  }

  const remove = async (visit: Visit) => {
    if (!window.confirm(`删除「${visit.place}」这条记录？`)) return
    setError('')
    try {
      await onDelete(visit)
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除失败')
    }
  }

  const cityOptions = cities
    .map((item) => ({
      city: item,
      count: visits.filter((visit) => visit.city === item.name).length,
    }))
    .filter((item) => item.count > 0)
    .sort(
      (a, b) =>
        b.count - a.count || a.city.name.localeCompare(b.city.name, 'zh-CN'),
    )

  const filtered = city ? visits.filter((visit) => visit.city === city) : visits
  const title = city ? shortCity(city) : shortProvince(province)

  return (
    <section>
      <button type="button" className="back-button" onClick={onBack}>
        ← 返回全国总览
      </button>
      <header className="province-header">
        <div>
          <h2>{title}</h2>
          <p className="muted">
            {city
              ? `${shortProvince(province)} · ${filtered.length} 条记录`
              : visits.length > 0
                ? `已点亮 · ${visits.length} 条记录${cityOptions.length > 0 ? ` · ${cityOptions.length} 个城市` : ''}`
                : '尚未点亮'}
          </p>
        </div>
        <div className="province-actions">
          {city && (
            <button type="button" onClick={() => onSelectCity(null)}>
              全省
            </button>
          )}
          {!showForm && (
            <button
              type="button"
              className="primary"
              onClick={() => {
                setEditing(null)
                setShowForm(true)
              }}
            >
              添加记录
            </button>
          )}
        </div>
      </header>

      {cityOptions.length > 0 && (
        <div className="city-chips">
          <button
            type="button"
            className={city === null ? 'chip active' : 'chip'}
            onClick={() => onSelectCity(null)}
          >
            全省
          </button>
          {cityOptions.map((item) => (
            <button
              key={item.city.adcode}
              type="button"
              className={city === item.city.name ? 'chip active' : 'chip'}
              onClick={() => onSelectCity(item.city.name)}
            >
              {shortCity(item.city.name)} <span>{item.count}</span>
            </button>
          ))}
        </div>
      )}

      {error && <p className="form-error">{error}</p>}

      {!city && visits.some((visit) => !visit.city) && (
        <p className="muted">
          有 {visits.filter((visit) => !visit.city).length}{' '}
          条记录还没有城市，点「编辑」补上。
        </p>
      )}

      {showForm || editing ? (
        <VisitForm
          key={editing?.id ?? 'new'}
          province={province}
          cities={cities}
          defaultCity={city ?? ''}
          initial={editing ?? undefined}
          submitting={busy}
          onSubmit={save}
          onCancel={closeForm}
        />
      ) : filtered.length === 0 ? (
        <p className="empty-hint">
          {title}
          还没有记录。添加第一条记录，把它点亮吧。
        </p>
      ) : (
        <ul className="visit-list">
          {filtered.map((visit) => (
            <li key={visit.id} className="visit-item">
              <div className="visit-head">
                <strong>{visit.place}</strong>
                <time>{formatMonth(visit.visitedMonth)}</time>
              </div>
              <div className="visit-meta">
                <span className="city-name">
                  {visit.city ? shortCity(visit.city) : '未填写城市'}
                </span>
                <span className="tag">{visit.category}</span>
                <span className="stars">{stars(visit.rating)}</span>
              </div>
              {visit.note && <p className="visit-note">{visit.note}</p>}
              <div className="visit-actions">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setEditing(visit)
                    setShowForm(true)
                  }}
                >
                  编辑
                </button>
                <button type="button" disabled={busy} onClick={() => remove(visit)}>
                  删除
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
