let scenario = 'normal'
export const catalogDevelopment = {
  configure(state) { scenario = state },
  clear() { scenario = 'normal' },
  async beforeOperation(operation, signal) {
    const selected = scenario
    if (selected === 'loading') {
      await new Promise((resolve, reject) => {
        const abort = () => reject(new DOMException('Operación cancelada', 'AbortError'))
        if (signal?.aborted) abort()
        else signal?.addEventListener('abort', abort, { once: true })
      })
    }
    if ((selected === 'error' && operation !== 'interaction') || (selected === 'action-error' && operation === 'interaction')) {
      scenario = 'normal'
      throw new Error('No pudimos completar la operación simulada. Intentá de nuevo.')
    }
    return selected === 'catalog-empty' ? 'empty' : selected
  },
}
