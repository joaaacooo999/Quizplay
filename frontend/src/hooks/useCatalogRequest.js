import { useEffect, useState } from 'react'
// El consumidor monta una instancia por selección. Abort + guard impiden respuestas obsoletas.
export function useCatalogRequest(request) {
  const [state, setState] = useState({ loading: true, data: null, error: '' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    request(controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ loading: false, data, error: '' })
    }).catch(error => {
      if (!controller.signal.aborted) setState({ loading: false, data: null, error: error.message })
    })
    return () => controller.abort()
  }, [request, attempt])
  function retry() { setState({ loading: true, data: null, error: '' }); setAttempt(n => n + 1) }
  return { ...state, retry }
}
