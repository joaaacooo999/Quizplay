import { accountService } from './index.js'
import { createMockCatalogService } from './mockCatalogService.js'
export const catalogDevelopment = import.meta.env.DEV
  ? (await import('../development/catalogScenarios.js')).catalogDevelopment
  : null
const create = () => createMockCatalogService({
  getProfile: options => accountService.readProfile(options),
  beforeOperation: catalogDevelopment?.beforeOperation,
})
export let catalogService = create()
export function resetCatalog() { catalogService = create(); catalogDevelopment?.clear() }
