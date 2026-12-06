import type { Visit } from './types'

export function shortProvince(name: string): string {
  return name
    .replace(/(壮族|回族|维吾尔)?自治区$/, '')
    .replace(/特别行政区$/, '')
    .replace(/[省市]$/, '')
}

export function shortCity(name: string): string {
  return name.replace(/(地区|盟)$/, '').replace(/市$/, '')
}

export function formatMonth(value: string): string {
  const [year, month] = value.split('-')
  if (!year || !month) return value
  return `${year}年${Number(month)}月`
}

export function stars(rating: number | null): string {
  if (!rating) return '未评分'
  return '★'.repeat(rating) + '☆'.repeat(5 - rating)
}

export function currentMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function sortVisits(visits: Visit[]): Visit[] {
  return [...visits].sort(
    (a, b) => b.visitedMonth.localeCompare(a.visitedMonth) || b.id - a.id,
  )
}
