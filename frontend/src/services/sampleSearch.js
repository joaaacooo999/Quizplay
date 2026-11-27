import { questionnaires } from '../data/sample.js'
export const normalizeSearch = (value) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
export function searchSamples(query) {
  const term = normalizeSearch(query.trim())
  return questionnaires.filter((item) =>
    normalizeSearch(`${item.title} ${item.mode} ${item.category}`).includes(term),
  )
}
