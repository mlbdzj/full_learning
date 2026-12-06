import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  CATEGORIES,
  type City,
  type Visit,
  type VisitInput,
} from '../types'
import { currentMonth } from '../format'

type Props = {
  province: string
  cities: City[]
  defaultCity: string
  initial?: Visit
  submitting: boolean
  onSubmit: (input: VisitInput) => Promise<void>
  onCancel: () => void
}

function initialInput(
  province: string,
  defaultCity: string,
  visit?: Visit,
): VisitInput {
  if (visit) {
    return {
      province: visit.province,
      city: visit.city || defaultCity,
      place: visit.place,
      visitedMonth: visit.visitedMonth,
      category: visit.category,
      rating: visit.rating,
      note: visit.note,
    }
  }
  return {
    province,
    city: defaultCity,
    place: '',
    visitedMonth: currentMonth(),
    category: '旅行',
    rating: null,
    note: '',
  }
}

export default function VisitForm({
  province,
  cities,
  defaultCity,
  initial,
  submitting,
  onSubmit,
  onCancel,
}: Props) {
  const [form, setForm] = useState<VisitInput>(() =>
    initialInput(province, defaultCity, initial),
  )
  const [error, setError] = useState('')

  const update = (patch: Partial<VisitInput>) =>
    setForm((previous) => ({ ...previous, ...patch }))

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const place = form.place.trim()
    if (!form.city) {
      setError('请选择城市')
      return
    }
    if (!place) {
      setError('请填写地点名称')
      return
    }
    if (!form.visitedMonth) {
      setError('请选择到访月份')
      return
    }

    setError('')
    try {
      await onSubmit({
        ...form,
        place,
        note: form.note.trim(),
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败')
    }
  }

  return (
    <form className="visit-form" onSubmit={submit}>
      <label htmlFor="city">城市</label>
      <select
        id="city"
        value={form.city}
        onChange={(event) => update({ city: event.target.value })}
      >
        <option value="">请选择城市</option>
        {cities.map((city) => (
          <option key={city.adcode} value={city.name}>
            {city.name}
          </option>
        ))}
      </select>

      <label htmlFor="place">地点名称</label>
      <input
        id="place"
        value={form.place}
        maxLength={50}
        placeholder="例如：西湖"
        autoFocus
        onChange={(event) => update({ place: event.target.value })}
      />

      <label htmlFor="visited-month">到访月份</label>
      <input
        id="visited-month"
        type="month"
        value={form.visitedMonth}
        onChange={(event) => update({ visitedMonth: event.target.value })}
      />

      <div className="form-row">
        <div>
          <label htmlFor="category">分类</label>
          <select
            id="category"
            value={form.category}
            onChange={(event) =>
              update({ category: event.target.value as VisitInput['category'] })
            }
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="rating">评分</label>
          <select
            id="rating"
            value={form.rating ?? ''}
            onChange={(event) =>
              update({
                rating: event.target.value ? Number(event.target.value) : null,
              })
            }
          >
            <option value="">未评分</option>
            {[1, 2, 3, 4, 5].map((value) => (
              <option key={value} value={value}>
                {value} 星
              </option>
            ))}
          </select>
        </div>
      </div>

      <label htmlFor="note">笔记 / 回忆</label>
      <textarea
        id="note"
        rows={3}
        maxLength={2000}
        value={form.note}
        placeholder="当时发生了什么？"
        onChange={(event) => update({ note: event.target.value })}
      />

      {error && <p className="form-error">{error}</p>}

      <div className="form-actions">
        <button type="submit" className="primary" disabled={submitting}>
          {submitting ? '保存中…' : '保存'}
        </button>
        <button type="button" onClick={onCancel} disabled={submitting}>
          取消
        </button>
      </div>
    </form>
  )
}
