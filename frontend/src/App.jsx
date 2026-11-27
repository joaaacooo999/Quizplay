import { lazy, Suspense, useEffect, useState } from 'react'
import Layout from './components/Layout.jsx'
import { Modal, Notice } from './components/ui.jsx'
import Home from './pages/Home.jsx'
import Explore from './pages/Explore.jsx'
import QuizDetail from './pages/QuizDetail.jsx'
import { catalogModes } from './data/catalog.js'
import { catalogDevelopment, resetCatalog } from './services/catalogService.js'
import Access from './pages/Access.jsx'
import Profile from './pages/Profile.jsx'
import EditProfile from './pages/EditProfile.jsx'
import { accountService, development } from './services/index.js'
import { help } from './data/sample.js'
import './App.css'
const DevPanel = import.meta.env.DEV ? lazy(() => import('./development/DevPanel.jsx')) : null
const routes = ['/', '/registro', '/inicio-sesion', '/perfil', '/editar-perfil']
const readRoute = () => (location.pathname.replace(/\/$/, '') || '/') + location.search
const knownRoute = path => routes.includes(path) || /^\/(modos|cuestionarios)\/[^/]+$/.test(path)
export default function App() {
  const [url, setRoute] = useState(readRoute)
  const [route, search = ''] = url.split('?')
  const modeId = route.startsWith('/modos/') ? route.split('/')[2] : null
  const [detailMode, setDetailMode] = useState(null)
  const [user, setUser] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [notice, setNotice] = useState('')
  const [demo, setDemo] = useState(null)
  const [revision, setRevision] = useState(0)
  function navigate(path, message = '') {
    if (location.pathname + location.search !== path) history.pushState(null, '', path)
    dispatchEvent(new PopStateEvent('popstate'))
    setNotice(message)
  }
  function selectDemo(path, state) {
    navigate(path)
    setDemo(development.configure(path, state))
    catalogDevelopment?.configure(state)
    setRevision((value) => value + 1)
  }
  function searchCatalog(query) {
    const params = new URLSearchParams(search)
    if (query) params.set('q', query); else params.delete('q')
    history.replaceState(null, '', route + (params.size ? `?${params}` : ''))
    setRoute(readRoute())
  }
  useEffect(() => {
    let previousPath = location.pathname
    const update = () => {
      development?.clear()
      catalogDevelopment?.clear()
      setDemo(null)
      setNotice('')
      setRoute(readRoute())
      setDialog(null)
      if (previousPath !== location.pathname) {
        window.scrollTo(0, 0)
        requestAnimationFrame(() => document.getElementById('main')?.focus())
      }
      previousPath = location.pathname
    }
    const click = (event) => {
      const anchor = event.target.closest('a')
      if (
        !anchor ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        anchor.target ||
        anchor.hasAttribute('download')
      )
        return
      const url = new URL(anchor.href)
      if (
        url.origin !== location.origin ||
        url.hash ||
        !knownRoute(url.pathname.replace(/\/$/, '') || '/')
      )
        return
      event.preventDefault()
      if (url.pathname + url.search !== location.pathname + location.search) {
        history.pushState(null, '', url.pathname + url.search)
        update()
      }
    }
    document.addEventListener('click', click)
    window.addEventListener('popstate', update)
    return () => {
      document.removeEventListener('click', click)
      window.removeEventListener('popstate', update)
    }
  }, [])
  useEffect(() => {
    document.title = `${{ '/': 'Inicio', '/registro': 'Registro', '/inicio-sesion': 'Inicio de sesión', '/perfil': 'Mi perfil', '/editar-perfil': 'Editar perfil' }[route] || catalogModes.find(m => m.id === modeId)?.name || (route.startsWith('/cuestionarios/') ? 'Ficha del cuestionario' : 'Página no encontrada')} · QuizPlay`
  }, [route, modeId])
  function mode(name) {
    navigate(`/modos/${catalogModes.find(m => m.name === name).id}`)
  }
  function signOut() {
    accountService.signOut()
    setUser(null)
    navigate('/')
    setRevision((value) => value + 1)
  }
  return (
    <Layout route={route} modeId={modeId || (route.startsWith('/cuestionarios/') && detailMode?.id === route.split('/')[2] ? detailMode.modeId : null)} user={user} onSignOut={signOut}>
      {notice && <Notice title={notice} />}
      {route === '/' ? (
        <Home user={user} onMode={mode} query={new URLSearchParams(search).get('q') || ''} onSearch={searchCatalog} revision={revision} />
      ) : modeId ? (
        <Explore modeId={modeId} search={search} onSearch={searchCatalog} revision={revision} />
      ) : route.startsWith('/cuestionarios/') ? (
        <QuizDetail key={`${route}-${user?.email || 'guest'}-${revision}`} id={route.split('/')[2]} user={user} onMode={setDetailMode} />
      ) : route === '/registro' || route === '/inicio-sesion' ? (
        <Access
          key={`${route}-${revision}`}
          demo={import.meta.env.DEV ? demo : null}
          register={route === '/registro'}
          onSignIn={(profile) => {
            setUser(profile)
            navigate('/perfil', route === '/registro' ? 'Cuenta creada' : 'Ingreso confirmado')
          }}
        />
      ) : route === '/perfil' ? (
        <Profile
          key={`${user?.email || 'guest'}-${revision}`}
          onHelp={(topic) => setDialog(help[topic])}
        />
      ) : route === '/editar-perfil' ? (
        <EditProfile key={revision} demo={import.meta.env.DEV ? demo : null}
          onUpdate={(profile, message) => { setUser(profile); navigate('/perfil', message) }} />
      ) : (
        <section className="card padded">
          <h1>Página no encontrada</h1>
          <a href="/">Volver al inicio</a>
        </section>
      )}
      {import.meta.env.DEV && (
        <Suspense fallback={null}>
          <DevPanel route={route} state={demo?.state || 'normal'} user={user}
            onSelect={selectDemo} onGuest={signOut}
            onReset={() => { development.reset(); resetCatalog(); signOut() }}
            onAccount={async () => {
              // Desmontar primero cualquier formulario/operación pendiente.
              selectDemo('/perfil', 'normal')
              const profile = await development.signIn()
              setUser(profile)
              setRevision((value) => value + 1)
            }} />
        </Suspense>
      )}
      {dialog && (
        <Modal compact={dialog[2] === 'mode'} title={dialog[0]} onClose={() => setDialog(null)}>
          <p>{dialog[1]}</p>
        </Modal>
      )}
    </Layout>
  )
}
