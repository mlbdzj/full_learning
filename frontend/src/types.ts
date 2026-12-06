export const CATEGORIES = ['旅行', '出差', '探亲', '其他'] as const
export type Category = (typeof CATEGORIES)[number]

export const TOTAL_PROVINCES = 34

export type City = {
  name: string
  adcode: number
  province: string
  lng: number
  lat: number
}

export type Visit = {
  id: number
  province: string
  city: string
  place: string
  visitedMonth: string
  category: Category
  rating: number | null
  note: string
  createdAt: string
  updatedAt: string
}

export type VisitInput = Omit<Visit, 'id' | 'createdAt' | 'updatedAt'>
export type VisitPatch = Partial<VisitInput>
