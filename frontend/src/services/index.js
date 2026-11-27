import { createMockAccountService } from './mockAccountService.js'
// Vite elimina este módulo y sus fixtures del build de producción.
export const development = import.meta.env.DEV
  ? (await import('../development/scenarios.js')).development
  : null
// Sigue siendo un adaptador ficticio en memoria; no autentica cuentas reales.
export const accountService = development?.accountService ?? createMockAccountService()
