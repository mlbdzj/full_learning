import rawCities from './data/cities.json'
import type { City } from './types'

export const CITIES = rawCities as City[]

export const CITY_INDEX = new Map<string, City>(
  CITIES.map((city) => [`${city.province}|${city.name}`, city]),
)

export const CITIES_BY_PROVINCE = (() => {
  const map = new Map<string, City[]>()
  for (const city of CITIES) {
    const list = map.get(city.province)
    if (list) {
      list.push(city)
    } else {
      map.set(city.province, [city])
    }
  }
  return map
})()
