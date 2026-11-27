import { useCallback, useEffect, useRef, useState } from 'react'

const routes = ['/', '/registro', '/inicio-sesion', '/perfil', '/editar-perfil']
export const readRoute = () => (location.pathname.replace(/\/$/, '') || '/') + location.search
const knownRoute = path => routes.includes(path) || /^\/(modos|cuestionarios)\/[^/]+$/.test(path)

export default function useAppNavigation(applyRoute, closeMenu) {
  const editGuardRef = useRef(null)
  const position = useRef(0)
  const departure = useRef(null)
  const replaying = useRef(false)
  const [asking, setAsking] = useState(false)

  const navigate = useCallback((path, message = '', afterNavigation) => {
    if (departure.current || replaying.current) return
    function go() {
      editGuardRef.current?.leave()
      if (location.pathname + location.search !== path) {
        history.pushState({ quizPlayPosition: ++position.current }, '', path)
      }
      applyRoute(message)
      return afterNavigation?.()
    }
    if (!editGuardRef.current?.dirty) return go()

    editGuardRef.current.cancelSave()
    return new Promise(resolve => {
      departure.current = { discard: () => resolve(go()), stay: () => resolve() }
      setAsking(true)
    })
  }, [applyRoute])

  function settleDeparture(discard) {
    const pending = departure.current
    if (!pending) return
    if (pending.restoring) {
      pending.discardAfterRestore = discard
      return
    }
    departure.current = null
    setAsking(false)
    if (discard) pending.discard()
    else pending.stay?.()
  }

  useEffect(() => {
    position.current = history.state?.quizPlayPosition ?? 0
    history.replaceState({ ...history.state, quizPlayPosition: position.current }, '')

    function pop(event) {
      let target = history.state?.quizPlayPosition
      if (!event.isTrusted && target === undefined) {
        target = position.current + 1
        history.replaceState({ ...history.state, quizPlayPosition: target }, '')
      }
      const pending = departure.current
      if (pending?.restoring && target === position.current) {
        pending.restoring = false
        if (pending.discardAfterRestore !== undefined) {
          departure.current = null
          setAsking(false)
          if (pending.discardAfterRestore) pending.discard()
          else pending.stay?.()
        } else setAsking(true)
        return
      }
      // popstate llega después de cambiar la entrada. Volver a la entrada del
      // formulario conserva la pila y permite repetir el salto si se descarta.
      if (!replaying.current && editGuardRef.current?.dirty &&
          target !== undefined && target !== position.current) {
        const delta = target - position.current
        editGuardRef.current.cancelSave()
        if (!pending) {
          departure.current = {
            discard: () => {
              editGuardRef.current?.leave()
              replaying.current = true
              history.go(delta)
            },
          }
        }
        departure.current.restoring = true
        history.go(-delta)
        return
      }
      replaying.current = false
      if (target !== undefined) position.current = target
      editGuardRef.current?.leave()
      applyRoute()
    }

    function click(event) {
      const anchor = event.target.closest('a')
      if (
        !anchor || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        anchor.target || anchor.hasAttribute('download')
      ) return
      if (anchor.getAttribute('href') === '#main') {
        event.preventDefault()
        document.getElementById('main')?.focus()
        return
      }
      const destination = new URL(anchor.href)
      if (destination.origin !== location.origin || destination.hash ||
          !knownRoute(destination.pathname.replace(/\/$/, '') || '/')) return
      event.preventDefault()
      const path = destination.pathname + destination.search
      if (path !== location.pathname + location.search) navigate(path)
      else closeMenu()
    }

    document.addEventListener('click', click)
    window.addEventListener('popstate', pop)
    return () => {
      document.removeEventListener('click', click)
      window.removeEventListener('popstate', pop)
    }
  }, [applyRoute, closeMenu, navigate])

  return { editGuardRef, navigate, asking, settleDeparture }
}
