import { catalogModes, catalogQuizzes, catalogGames, catalogRatings, REFERENCE_DATE } from '../data/catalog.js'
import { normalizeSearch } from './sampleSearch.js'
import { ServiceError } from './mockAccountService.js'

export const EMOJIS = ['👍', '❤️', '🎉']
export const quizPath = (id) => `/cuestionarios/${encodeURIComponent(id)}`
export function createMockCatalogService({
  delay = 250, getProfile = async () => null, beforeOperation = async () => {},
  quizzes = catalogQuizzes, games = catalogGames, initialRatings = catalogRatings,
  referenceDate = REFERENCE_DATE,
} = {}) {
  let ratings = structuredClone(initialRatings)
  const saved = new Map(), reactions = new Map(), comments = [], reports = []
  const accountId = profile => profile?.fixture ? 'sample-player' : profile?.email ?? null
  const end = new Date(referenceDate).getTime(), start = end - 7 * 86400000
  const publicQuiz = id => {
    const quiz = quizzes.find(q => q.id === id && q.public)
    if (!quiz) throw new ServiceError('El cuestionario no existe o no está disponible.')
    return quiz
  }
  async function begin(operation, signal, requiresAccount = false) {
    signal?.throwIfAborted()
    const profile = await getProfile({ signal })
    if (requiresAccount && !profile) throw new ServiceError('Iniciá sesión para realizar esta acción.')
    const scenario = await beforeOperation(operation, signal)
    await new Promise((resolve, reject) => {
      const abort = () => { clearTimeout(timer); reject(new DOMException('Operación cancelada', 'AbortError')) }
      const timer = setTimeout(() => { signal?.removeEventListener('abort', abort); resolve() }, delay)
      if (signal?.aborted) abort()
      else signal?.addEventListener('abort', abort, { once: true })
    })
    const current = await getProfile({ signal })
    signal?.throwIfAborted()
    if (accountId(current) !== accountId(profile)) throw new ServiceError('La sesión cambió. Volvé a intentar la acción.')
    return { profile: current, actor: accountId(current), scenario }
  }
  function view(quiz, actor) {
    const finished = games.filter(g => g.quizId === quiz.id && g.status === 'finished' && new Date(g.finishedAt).getTime() <= end)
    const votes = ratings.filter(r => r.quizId === quiz.id)
    return {
      ...quiz, finishedCount: finished.length,
      trendingCount: finished.filter(g => new Date(g.finishedAt).getTime() > start).length,
      ratingCount: votes.length, ratingMean: votes.length ? votes.reduce((sum, r) => sum + r.value, 0) / votes.length : null,
      played: actor ? finished.some(g => g.accountId === actor) : false,
      saved: saved.get(actor)?.has(quiz.id) ?? false,
      myRating: votes.find(r => r.accountId === actor)?.value ?? null,
      comments: comments.filter(c => c.quizId === quiz.id).map(c => ({ ...c })),
      reactions: EMOJIS.map(emoji => ({ emoji, count: [...reactions.values()].filter(r => r.quizId === quiz.id && r.emoji === emoji).length, selected: reactions.get(`${actor}:${quiz.id}:${emoji}`)?.emoji === emoji })),
    }
  }
  return {
    async explore({ modeId, categoryId = '', query = '' } = {}, { signal } = {}) {
      const { actor, scenario } = await begin('explore', signal)
      const mode = modeId ? catalogModes.find(m => m.id === modeId) : null
      if (modeId && !mode) throw new ServiceError('Este modo no está disponible.')
      if (categoryId && !mode?.categories.some(c => c.id === categoryId)) throw new ServiceError('Esta categoría no pertenece al modo seleccionado.')
      const term = normalizeSearch(query.trim())
      const items = scenario === 'empty' ? [] : quizzes.filter(q => q.public && (!modeId || q.modeId === modeId) && (!categoryId || q.categoryId === categoryId) && normalizeSearch(`${q.title} ${q.mode} ${q.category}`).includes(term)).map(q => view(q, actor))
      const order = (field) => [...items].sort((a, b) => (b[field] > a[field] ? 1 : b[field] < a[field] ? -1 : a.id.localeCompare(b.id)))
      return { mode, items, referenceDate, sections: [
        { id: 'recent', title: 'Recientes', description: 'Últimos cuestionarios incorporados.', items: order('addedAt') },
        { id: 'popular', title: 'Populares', description: 'Por total de partidas finalizadas.', items: order('finishedCount') },
        { id: 'trending', title: 'Tendencias', description: 'Por partidas finalizadas en los últimos siete días de la muestra.', items: order('trendingCount') },
        { id: 'editor', title: 'Selección del Editor', description: 'Destacados por administración en este ejemplo.', items: items.filter(q => q.editorPick) },
      ] }
    },
    async detail(id, { signal } = {}) {
      const { actor } = await begin('detail', signal)
      return view(publicQuiz(id), actor)
    },
    async saved({ signal } = {}) {
      const { actor } = await begin('saved', signal, true)
      return quizzes.filter(q => q.public && saved.get(actor)?.has(q.id)).map(q => view(q, actor))
    },
    async interact(id, action, value, { signal } = {}) {
      const { actor, profile } = await begin('interaction', signal, ['save', 'comment', 'react', 'rate'].includes(action))
      const quiz = publicQuiz(id)
      let message
      switch (action) {
        case 'play':
          message = 'Las partidas todavía no están implementadas en esta etapa. No se creó ninguna partida ni se modificó tu actividad.'
          break
        case 'share':
          return { path: quizPath(id), message: 'Enlace listo para compartir.' }
        case 'save': {
          const list = saved.get(actor) ?? new Set()
          if (list.has(id)) { list.delete(id); message = 'Retirado de tus guardados.' }
          else { list.add(id); message = 'Guardado en tu cuenta de prueba.' }
          saved.set(actor, list)
          break
        }
        case 'rate':
          if (!Number.isInteger(value) || value < 1 || value > 5) throw new ServiceError('La valoración debe ser un entero de una a cinco estrellas.')
          ratings = ratings.filter(r => r.quizId !== id || r.accountId !== actor)
          ratings.push({ quizId: id, accountId: actor, value })
          message = 'Valoración guardada.'
          break
        case 'comment':
          if (typeof value !== 'string' || !value.trim()) throw new ServiceError('Escribí un comentario antes de enviarlo.')
          comments.push({ id: `comment-${comments.length + 1}`, quizId: id, accountId: actor, author: profile.name, text: value.trim() })
          message = 'Comentario publicado en la simulación.'
          break
        case 'react': {
          if (!EMOJIS.includes(value)) throw new ServiceError('Elegí una reacción disponible.')
          const key = `${actor}:${id}:${value}`
          if (reactions.has(key)) { reactions.delete(key); message = 'Reacción retirada.' }
          else { reactions.set(key, { quizId: id, accountId: actor, emoji: value }); message = 'Reacción guardada.' }
          break
        }
        case 'report': {
          if (typeof value !== 'string' || !value.trim()) throw new ServiceError('Describí el problema antes de enviar el reporte.')
          const report = { id: `report-${reports.length + 1}`, quizId: id, title: quiz.title, modeId: quiz.modeId, categoryId: quiz.categoryId, context: 'questionnaire', accountId: actor, description: value.trim() }
          reports.push(report)
          return { report: { ...report }, detail: view(quiz, actor), message: `Reporte simulado ${report.id} recibido para «${quiz.title}».` }
        }
        default: throw new ServiceError('Acción no disponible.')
      }
      return { detail: view(quiz, actor), message }
    },
  }
}
