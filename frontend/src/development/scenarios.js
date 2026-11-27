import samplePhoto from '../assets/foto-perfil-muestra.jpg?inline'
import { createMockAccountService, ServiceError } from '../services/mockAccountService.js'

export const credentials = { email: 'luna@ejemplo.com', password: 'quizplay' }
const registrationPassword = 'QuizPlayMuestra2026'
export const seedAccounts = [{
  password: credentials.password,
  profile: { email: credentials.email, name: 'luna_quiz', photo: samplePhoto,
    fixture: true, timezone: 'Argentina (UTC−3)' },
}]
const create = () => createMockAccountService({ seedAccounts })
let service = create()
let scenario = { route: '/', state: 'normal' }
let sequence = 0
const accountService = Object.fromEntries(
  ['register', 'signIn', 'readProfile', 'updateProfile'].map((operation) => [operation,
    async (...args) => {
      const signal = (operation === 'readProfile' ? args[0] : args[1])?.signal
      const selected = scenario
      const target = service
      const matches = operation === ({ '/registro': 'register', '/inicio-sesion': 'signIn',
        '/perfil': 'readProfile', '/editar-perfil': 'updateProfile' }[selected.route])
      if (matches && selected.state === 'loading') {
        // Carga retenida para inspección; salir del estado aborta la operación.
        await new Promise((resolve, reject) => {
          const abort = () => reject(new DOMException('Operación cancelada', 'AbortError'))
          if (signal?.aborted) abort()
          else signal?.addEventListener('abort', abort, { once: true })
        })
      }
      if (matches && selected.state === 'error')
        throw new ServiceError('No se pudo guardar el perfil. Intentá de nuevo.')
      return target[operation](...args)
    },
  ]),
)
accountService.signOut = () => service.signOut()

export const development = {
  accountService,
  clear() { scenario = { route: '/', state: 'normal' } },
  reset() { service = create(); this.clear() },
  async signIn() { this.clear(); return service.signIn(credentials) },
  configure(route, state) {
    scenario = { route, state }
    return {
      state,
      autoSubmit: state !== 'normal',
      values: state === 'empty' ? { email: '', password: '' }
        : route === '/registro'
          ? { email: state === 'existing' ? credentials.email : `muestra${++sequence}@ejemplo.com`,
            password: registrationPassword }
          : { ...credentials, password: state === 'invalid' ? 'incorrecta' : credentials.password },
      name: `Luna muestra ${++sequence}`,
    }
  },
}
