import type { Visit, VisitInput, VisitPatch } from './types'

const BASE = '/api/visits'

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  if (!response.ok) {
    let message = `请求失败（${response.status}）`
    try {
      const body = (await response.json()) as { detail?: unknown }
      if (typeof body.detail === 'string') message = body.detail
    } catch {
      // 非 JSON 错误体，保留默认提示
    }
    throw new Error(message)
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export const listVisits = () => request<Visit[]>(BASE)

export const createVisit = (input: VisitInput) =>
  request<Visit>(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })

export const updateVisit = (id: number, patch: VisitPatch) =>
  request<Visit>(`${BASE}/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  })

export const removeVisit = (id: number) =>
  request<void>(`${BASE}/${id}`, { method: 'DELETE' })

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '请求失败'
}
