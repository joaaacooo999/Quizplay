import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createMockAccountService } from '../src/services/mockAccountService.js'
import { searchSamples } from '../src/services/sampleSearch.js'

const seedAccounts = [{ password: 'quizplay', profile: { email: 'luna@ejemplo.com', name: 'luna_quiz', photo: null, fixture: true } }]

test('unicidad normalizada, credenciales y aislamiento de perfiles', async () => {
  const service = createMockAccountService({ delay: 0, seedAccounts })
  assert.equal(await service.readProfile(), null)
  await assert.rejects(
    service.register({ email: ' LUNA@ejemplo.com ', password: 'x' }),
    { field: 'email' },
  )
  await assert.rejects(
    service.signIn({ email: 'luna@ejemplo.com', password: 'incorrecta' }),
  )
  await service.register({ email: 'nueva@ejemplo.com', password: 'x' })
  assert.equal((await service.readProfile()).email, 'nueva@ejemplo.com')
  const fresh = await service.signIn({
    email: 'nueva@ejemplo.com',
    password: 'x',
  })
  assert.equal(fresh.fixture, false)
  assert.notEqual(fresh.name, 'luna_quiz')
  await service.updateProfile({
    name: 'Otra',
    photo: 'foto-ficticia',
    fixture: true,
  })
  assert.equal((await service.readProfile()).fixture, false)
  service.signOut()
  await assert.rejects(service.updateProfile({ name: 'intruso' }))
  const luna = await service.signIn({
    email: 'luna@ejemplo.com',
    password: 'quizplay',
  })
  assert.equal(luna.name, 'luna_quiz')
  luna.name = 'mutación externa'
  assert.equal((await service.readProfile()).name, 'luna_quiz')
})
test('operaciones abortadas no registran, autentican ni guardan', async () => {
  const service = createMockAccountService({ delay: 5, seedAccounts })
  async function abort(operation) {
    const controller = new AbortController()
    const promise = operation(controller.signal)
    controller.abort()
    await assert.rejects(promise, { name: 'AbortError' })
  }
  await abort((signal) =>
    service.register(
      { email: 'cancelada@ejemplo.com', password: 'x' },
      { signal },
    ),
  )
  await assert.rejects(
    service.signIn({ email: 'cancelada@ejemplo.com', password: 'x' }),
  )
  await abort((signal) =>
    service.signIn(
      { email: 'luna@ejemplo.com', password: 'quizplay' },
      { signal },
    ),
  )
  assert.equal(await service.readProfile(), null)
  await service.signIn({ email: 'luna@ejemplo.com', password: 'quizplay' })
  await abort((signal) =>
    service.updateProfile({ name: 'No guardar', photo: null }, { signal }),
  )
  assert.equal((await service.readProfile()).name, 'luna_quiz')
  await abort((signal) => service.readProfile({ signal }))
})
test('la búsqueda tolera tildes y se limita a los tres cuestionarios', () => {
  assert.equal(searchSamples('').length, 3)
  assert.equal(searchSamples('MUSICA')[0].mode, 'Music Quiz')
  assert.equal(searchSamples('geo').length, 1)
  assert.deepEqual(searchSamples('luna_quiz'), [])
})

test('el adaptador sin semillas no contiene la cuenta de desarrollo', async () => {
  const service = createMockAccountService({ delay: 0 })
  await assert.rejects(service.signIn({ email: 'luna@ejemplo.com', password: 'quizplay' }))
})
