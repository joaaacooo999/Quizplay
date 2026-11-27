import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createMockCatalogService } from '../src/services/mockCatalogService.js'
import { catalogQuizzes, catalogGames, REFERENCE_DATE } from '../src/data/catalog.js'

function setup(extra = {}) {
  let profile = null
  return { service: createMockCatalogService({ delay: 0, getProfile: async () => profile, ...extra }), login: value => { profile = value } }
}
test('exploración pública, tres modos, categorías y búsqueda normalizada', async () => {
  const { service } = setup()
  assert.equal((await service.explore()).items.length, 12)
  for (const modeId of ['music', 'geo', 'trivia']) {
    const result = await service.explore({ modeId })
    assert.equal(result.items.length, 4)
    assert.ok(result.items.every(q => q.modeId === modeId && q.cover && q.title && q.category))
    assert.equal((await service.explore({ modeId, categoryId: result.mode.categories[0].id })).items.length, 2)
    assert.equal((await service.explore({ modeId, categoryId: result.mode.categories[2].id })).items.length, 0)
  }
  assert.deepEqual((await service.explore({ query: ' MÚSICA POP ' })).items.map(q => q.id), ['music-3'])
  assert.equal((await service.explore({ modeId: 'geo', query: 'MÚSICA' })).items.length, 0)
  assert.equal((await service.explore({ modeId: 'music', categoryId: 'rock', query: 'pop' })).items.length, 0)
  await assert.rejects(service.explore({ modeId: 'geo', categoryId: 'rock' }))
  await assert.rejects(service.explore({ modeId: 'otro' }))
  await assert.rejects(service.detail('inexistente'))
  await assert.rejects(service.detail('no-disponible'))
})
test('secciones desde fechas y estados; órdenes diferentes en los tres modos', async () => {
  const { service } = setup()
  for (const modeId of ['music', 'geo', 'trivia']) {
    const { sections } = await service.explore({ modeId })
    assert.deepEqual(sections[0].items.map(q => q.id), [4, 3, 2, 1].map(n => `${modeId}-${n}`))
    assert.deepEqual(sections[1].items.map(q => q.finishedCount), [20, 11, 6, 0])
    assert.deepEqual(sections[2].items.map(q => q.trendingCount), [8, 2, 1, 0])
    assert.equal(sections[1].items[0].id, `${modeId}-1`)
    assert.equal(sections[2].items[0].id, `${modeId}-2`)
    assert.deepEqual(sections[3].items.map(q => q.id), [`${modeId}-3`])
  }
  const end = new Date(REFERENCE_DATE).getTime(), start = end - 7 * 86400000
  const games = [
    ['finished', start], ['finished', start + 1], ['finished', end], ['finished', end + 1],
    ['pending', end], ['discarded', end],
  ].map(([status, date]) => ({ quizId: 'music-1', accountId: 'example', status, finishedAt: new Date(date).toISOString() }))
  const boundary = setup({ games }).service
  const q = await boundary.detail('music-1')
  assert.equal(q.finishedCount, 3)
  assert.equal(q.trendingCount, 2)
})
test('fichas sin descripción, partidas ni valoraciones; permisos y Jugar inerte', async () => {
  const { service } = setup()
  const empty = await service.detail('music-4')
  assert.equal(empty.description, null)
  assert.equal(empty.finishedCount, 0)
  assert.equal(empty.ratingMean, null)
  assert.equal(empty.ratingCount, 0)
  for (const [action, value] of [['save'], ['comment', 'Hola'], ['react', '👍'], ['rate', 5]]) {
    await assert.rejects(service.interact('music-1', action, value), /Iniciá sesión/)
  }
  await assert.rejects(service.saved(), /Iniciá sesión/)
  const before = await service.detail('music-1')
  assert.match((await service.interact('music-1', 'play')).message, /No se creó/)
  assert.deepEqual(await service.detail('music-1'), before)
  assert.equal((await service.interact('music-1', 'share')).path, '/cuestionarios/music-1')
  const { report } = await service.interact('music-1', 'report', 'Audio de ejemplo incorrecto')
  assert.deepEqual({ id: report.quizId, mode: report.modeId, context: report.context, actor: report.accountId, description: report.description }, { id: 'music-1', mode: 'music', context: 'questionnaire', actor: null, description: 'Audio de ejemplo incorrecto' })
  await assert.rejects(service.interact('music-1', 'report', '  '))
})
test('actividad, guardados, reacciones y valoraciones se separan entre cuentas', async () => {
  const { service, login } = setup()
  login({ email: 'luna@ejemplo.com', name: 'Luna', fixture: true })
  assert.equal((await service.detail('music-1')).played, true)
  assert.equal((await service.detail('music-4')).played, false) // solo pendiente y descartada
  await service.interact('music-1', 'save')
  await service.interact('music-1', 'react', '👍')
  await service.interact('music-1', 'rate', 1)
  await service.interact('music-1', 'comment', 'Comentario público de Luna')
  login({ email: 'nueva@ejemplo.com', name: 'Nueva' })
  const fresh = await service.detail('music-1')
  assert.equal(fresh.played, false)
  assert.equal(fresh.saved, false)
  assert.equal(fresh.myRating, null)
  assert.equal(fresh.reactions[0].selected, false)
  assert.equal(fresh.reactions[0].count, 1)
  assert.equal(fresh.comments[0].author, 'Luna') // público, no se atribuye a la nueva cuenta
  assert.deepEqual(await service.saved(), [])
  await service.interact('music-1', 'save')
  await service.interact('music-1', 'save')
  login({ email: 'luna@ejemplo.com', name: 'Luna', fixture: true })
  assert.equal((await service.saved())[0].id, 'music-1')
  const before = await service.detail('music-1')
  await service.interact('music-1', 'play')
  assert.deepEqual(await service.detail('music-1'), before)
  assert.equal((await service.interact('music-1', 'react', '👍')).detail.reactions[0].count, 0)
})
test('valoraciones enteras 1–5, media/cantidad consistentes y actualización sin duplicar', async () => {
  const { service, login } = setup()
  login({ email: 'uno@ejemplo.com', name: 'Uno' })
  for (const value of [-1, 0, 6, 1.5, NaN, Infinity, '5', null]) await assert.rejects(service.interact('music-4', 'rate', value))
  assert.equal((await service.detail('music-4')).ratingCount, 0)
  let result = (await service.interact('music-4', 'rate', 1)).detail
  assert.equal(result.ratingCount, 1); assert.equal(result.ratingMean, 1)
  result = (await service.interact('music-4', 'rate', 5)).detail
  assert.equal(result.ratingCount, 1); assert.equal(result.ratingMean, 5)
  login({ email: 'dos@ejemplo.com', name: 'Dos' })
  result = (await service.interact('music-4', 'rate', 3)).detail
  assert.equal(result.ratingCount, 2); assert.equal(result.ratingMean, 4)
  await assert.rejects(service.interact('music-4', 'comment', '  '))
  await assert.rejects(service.interact('music-4', 'react', 'otro'))
})
test('fallos y cancelación no mutan; reintento y cambio de cuenta durante operación', async () => {
  let fail = true
  const { service, login } = setup({ delay: 15, beforeOperation: async op => { if (op === 'interaction' && fail) { fail = false; throw new Error('fallo') } } })
  login({ email: 'uno@ejemplo.com' })
  await assert.rejects(service.interact('music-1', 'rate', 3), /fallo/)
  assert.equal((await service.detail('music-1')).ratingCount, 2)
  const c = new AbortController()
  const canceled = service.interact('music-1', 'save', null, { signal: c.signal }); c.abort()
  await assert.rejects(canceled, { name: 'AbortError' })
  assert.equal((await service.detail('music-1')).saved, false)
  const changed = service.interact('music-1', 'rate', 3)
  setTimeout(() => login({ email: 'dos@ejemplo.com' }), 5)
  await assert.rejects(changed, /sesión cambió/)
  assert.equal((await service.detail('music-1')).ratingCount, 2)
  assert.equal((await service.interact('music-1', 'rate', 3)).detail.ratingCount, 3)
  const q = await service.detail('music-1'); q.comments.push({ text: 'externo' })
  assert.equal((await service.detail('music-1')).comments.length, 0)
  assert.equal(catalogQuizzes.length, 13); assert.equal(catalogGames.filter(g => g.status === 'finished').length, 111)
})
