// Ejemplos ficticios, no constituyen un catálogo aprobado.
export const REFERENCE_DATE = '2026-10-08T23:59:59.999-03:00'
export const catalogModes = [
  { id: 'music', name: 'Music Quiz', icon: '♪', categories: [{ id: 'rock', name: 'Rock' }, { id: 'pop', name: 'Pop' }, { id: 'jazz', name: 'Jazz' }] },
  { id: 'geo', name: 'Geo Quiz', icon: '◎', categories: [{ id: 'capitales', name: 'Capitales' }, { id: 'paisajes', name: 'Paisajes' }, { id: 'islas', name: 'Islas' }] },
  { id: 'trivia', name: 'Trivia', icon: '?', categories: [{ id: 'ciencia', name: 'Ciencia' }, { id: 'cultura', name: 'Cultura general' }, { id: 'deportes', name: 'Deportes' }] },
]
const titles = [
  ['Rock de acá', 'Guitarras del mundo', 'Música pop de los 2000', 'Nuevas voces'],
  ['Capitales del sur', 'Capitales del mundo', 'Paisajes de Argentina', 'Rutas por descubrir'],
  ['Ciencia cotidiana', 'El universo en preguntas', 'Cultura en juego', 'Ideas y descubrimientos'],
]
export const catalogQuizzes = catalogModes.flatMap((mode, m) => titles[m].map((title, i) => ({
  id: `${mode.id}-${i + 1}`, title, modeId: mode.id, mode: mode.name,
  categoryId: mode.categories[i < 2 ? 0 : 1].id,
  category: mode.categories[i < 2 ? 0 : 1].name,
  cover: `/covers/${mode.id}.svg`,
  description: i === 3 ? null : `Un recorrido de ejemplo por ${title.toLowerCase()}. Explorá este cuestionario ficticio de ${mode.name}.`,
  author: ['Luna · autora de muestra', 'Equipo de ejemplo', 'Alex · autor de muestra', 'Sol · autora de muestra'][i],
  createdAt: `2026-09-${String(10 + i).padStart(2, '0')}T12:00:00-03:00`,
  addedAt: `2026-10-0${i + 1}T12:00:00-03:00`,
  editorPick: i === 2, public: true,
})))
catalogQuizzes.push({ ...catalogQuizzes[0], id: 'no-disponible', public: false })
// Cada registro representa una partida, con estado y fecha (sin puntajes ni motor de juego).
export const catalogGames = catalogQuizzes.filter(q => q.public).flatMap((quiz, index) => {
  const type = index % 4
  const old = [18, 3, 5, 0][type], recent = [2, 8, 1, 0][type]
  return [
    ...Array.from({ length: old }, (_, i) => ({ quizId: quiz.id, accountId: i === 0 ? 'sample-player' : `example-${i}`, status: 'finished', finishedAt: '2026-09-25T15:00:00-03:00' })),
    ...Array.from({ length: recent }, (_, i) => ({ quizId: quiz.id, accountId: `recent-${i}`, status: 'finished', finishedAt: `2026-10-0${2 + i % 7}T15:00:00-03:00` })),
    { quizId: quiz.id, accountId: 'sample-player', status: 'pending', finishedAt: null },
    { quizId: quiz.id, accountId: 'sample-player', status: 'discarded', finishedAt: '2026-10-07T15:00:00-03:00' },
  ]
})
export const catalogRatings = catalogQuizzes.filter(q => q.public && !q.id.endsWith('-4')).flatMap(q => [
  { quizId: q.id, accountId: 'example-a', value: 4 },
  { quizId: q.id, accountId: 'example-b', value: 5 },
])
