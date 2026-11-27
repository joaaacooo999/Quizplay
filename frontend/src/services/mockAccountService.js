// Adaptador temporal: solo datos ficticios en memoria. NO es autenticación real.
// La API Node/Express futura debe validar credenciales, permisos y propiedad.
import { getPasswordErrors, normalizeProfileName, requiredProfileName } from './accountValidation.js'

export class ServiceError extends Error {
  constructor(message, field) {
    super(message)
    this.field = field
  }
}
export function createMockAccountService({
  delay = 350,
  seedAccounts = [],
} = {}) {
  const accounts = new Map(seedAccounts.map(({ password, profile }) =>
    [profile.email, { password, profile: { ...profile } }],
  ))
  let session = null
  const wait = (signal) =>
    new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(new DOMException('Operación cancelada', 'AbortError'))
        return
      }
      const abort = () => {
        clearTimeout(timer)
        reject(new DOMException('Operación cancelada', 'AbortError'))
      }
      const timer = setTimeout(() => {
        signal?.removeEventListener('abort', abort)
        resolve()
      }, delay)
      signal?.addEventListener('abort', abort, { once: true })
    })
  const current = () => accounts.get(session)?.profile ?? null
  return {
    async register({ email, password }, { signal } = {}) {
      await wait(signal)
      signal?.throwIfAborted()
      const errors = getPasswordErrors(password)
      if (errors.length) throw new ServiceError(errors.join(' '), 'password')
      const key = email.trim().toLowerCase()
      if (accounts.has(key))
        throw new ServiceError('Este correo ya está registrado.', 'email')
      const profile = {
        email: key,
        name: key.split('@')[0],
        photo: null,
        fixture: false,
        timezone: 'Argentina (UTC−3)',
      }
      accounts.set(key, { password, profile })
      session = key
      return { ...profile }
    },
    async signIn({ email, password }, { signal } = {}) {
      await wait(signal)
      signal?.throwIfAborted()
      const key = email.trim().toLowerCase(),
        account = accounts.get(key)
      if (!account || account.password !== password)
        throw new ServiceError(
          'El correo o la contraseña no son correctos. Revisá e intentá de nuevo.',
        )
      session = key
      return { ...account.profile }
    },
    async readProfile({ signal } = {}) {
      await wait(signal)
      return current() ? { ...current() } : null
    },
    async updateProfile({ name, photo }, { signal } = {}) {
      const editingAccount = current()
      await wait(signal)
      signal?.throwIfAborted()
      if (!editingAccount || editingAccount !== current())
        throw new ServiceError('Iniciá sesión para editar tu perfil.')
      const normalizedName = normalizeProfileName(name)
      if (!normalizedName) throw new ServiceError(requiredProfileName, 'username')
      // Solo se admiten campos de presentación; nunca actividad o permisos del cliente.
      Object.assign(editingAccount, { name: normalizedName, photo })
      return { ...editingAccount }
    },
    signOut() {
      session = null
    },
  }
}
