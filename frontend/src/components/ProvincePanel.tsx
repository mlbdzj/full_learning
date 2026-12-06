import { useState } from 'react'
import type { Visit, VisitInput } from '../types'
import { formatMonth, shortProvince, stars } from '../format'
import VisitForm from './VisitForm'

type Props = {
  province: string
  visits: Visit[]
  busy: boolean
  onSave: (input: VisitInput, editing: Visit | null) => Promise<void>
  onDelete: (visit: Visit) => Promise<void>
}

export default function ProvincePanel({
  province,
  visits,
  busy,
  onSave,
  onDelete,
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

  const shortName = shortProvince(province)

  return (
    <section>
      <header className="province-header">
        <div>
          <h2>{shortName}</h2>
          <p className="muted">
            {visits.length > 0 ? `已点亮 · ${visits.length} 条记录` : '尚未点亮'}
          </p>
        </div>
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
      </header>

      {error && <p className="form-error">{error}</p>}

      {showForm || editing ? (
        <VisitForm
          key={editing?.id ?? 'new'}
          province={province}
          initial={editing ?? undefined}
          submitting={busy}
          onSubmit={save}
          onCancel={closeForm}
        />
      ) : visits.length === 0 ? (
        <p className="empty-hint">
          {shortName}还没有足迹。添加第一条记录，把它点亮吧。
        </p>
      ) : (
        <ul className="visit-list">
          {visits.map((visit) => (
            <li key={visit.id} className="visit-item">
              <div className="visit-head">
                <strong>{visit.place}</strong>
                <time>{formatMonth(visit.visitedMonth)}</time>
              </div>
              <div className="visit-meta">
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
