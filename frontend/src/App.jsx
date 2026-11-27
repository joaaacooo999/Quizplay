import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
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
import useAppNavigation, { readRoute } from './hooks/useAppNavigation.js'
import './App.css'
const DevPanel = import.meta.env.DEV ? lazy(() => import('./development/DevPanel.jsx')) : null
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
  const [mobileOpen, setMobileOpen] = useState(false)
  const previousPath = useRef(location.pathname)
  const closeMenu = useCallback(() => setMobileOpen(false), [setMobileOpen])
  const applyRoute = useCallback((message = '') => {
    development?.clear()
    catalogDevelopment?.clear()
    setDemo(null)
    setNotice(message)
    setRoute(readRoute())
    setDialog(null)
    closeMenu()
    if (previousPath.current !== location.pathname) {
      window.scrollTo(0, 0)
      requestAnimationFrame(() => document.getElementById('main')?.focus())
    }
    previousPath.current = location.pathname
  }, [closeMenu, setDemo, setNotice, setRoute, setDialog])
  const { editGuardRef, navigate, asking, settleDeparture } = useAppNavigation(applyRoute, closeMenu)
  function configureDemo(path, state) {
    setDemo(development.configure(path, state))
    catalogDevelopment?.configure(state)
    setRevision((value) => value + 1)
  }
  function selectDemo(path, state) {
    navigate(path, '', () => configureDemo(path, state))
  }
  function searchCatalog(query) {
    const params = new URLSearchParams(search)
    if (query) params.set('q', query); else params.delete('q')
    history.replaceState(history.state, '', route + (params.size ? `?${params}` : ''))
    setRoute(readRoute())
  }
  useEffect(() => {
    document.title = `${{ '/': 'Inicio', '/registro': 'Registro', '/inicio-sesion': 'Inicio de sesión', '/perfil': 'Mi perfil', '/editar-perfil': 'Editar perfil' }[route] || catalogModes.find(m => m.id === modeId)?.name || (route.startsWith('/cuestionarios/') ? 'Ficha del cuestionario' : 'Página no encontrada')} · QuizPlay`
  }, [route, modeId])
  function mode(name) {
    navigate(`/modos/${catalogModes.find(m => m.name === name).id}`)
  }
  function signOut(afterNavigation) {
    navigate('/', '', () => {
      afterNavigation?.()
      accountService.signOut()
      setUser(null)
      setRevision((value) => value + 1)
    })
  }
  return (
    <Layout route={route} modeId={modeId || (route.startsWith('/cuestionarios/') && detailMode?.id === route.split('/')[2] ? detailMode.modeId : null)} user={user} onSignOut={() => signOut()} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen}>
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
        <EditProfile key={revision} demo={import.meta.env.DEV ? demo : null} editGuardRef={editGuardRef}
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
            onSelect={selectDemo} onGuest={() => signOut()}
            onReset={() => signOut(() => { development.reset(); resetCatalog() })}
            onAccount={() => navigate('/perfil', '', async () => {
              // Desmontar primero cualquier formulario/operación pendiente.
              configureDemo('/perfil', 'normal')
              const profile = await development.signIn()
              setUser(profile)
              setRevision((value) => value + 1)
            })} />
        </Suspense>
      )}
      {dialog && (
        <Modal compact={dialog[2] === 'mode'} title={dialog[0]} onClose={() => setDialog(null)}>
          <p>{dialog[1]}</p>
        </Modal>
      )}
      {asking && (
        <Modal compact title="Cambios sin guardar" showClose={false}
          describedBy="unsaved-changes" onClose={() => settleDeparture(false)}>
          <p id="unsaved-changes">Si salís de la edición, vas a perder los cambios del perfil.</p>
          <div className="actions">
            <button className="secondary" onClick={() => settleDeparture(false)} autoFocus>
              Seguir editando
            </button>
            <button className="secondary" onClick={() => settleDeparture(true)}>
              Descartar cambios
            </button>
          </div>
        </Modal>
      )}
    </Layout>
  )
}
