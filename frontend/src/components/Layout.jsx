import { useEffect, useState } from 'react'
import logo from '../assets/logo-quizplay.png'
import compactLogo from '../assets/Q-logo-original.png'
import { catalogModes as modes } from '../data/catalog.js'
import { Modal } from './ui.jsx'

export default function Layout({ route, modeId, user, onSignOut, children }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('quizplay-theme') === 'dark'
        ? 'dark'
        : 'light'
    } catch {
      return 'light'
    }
  })
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('quizplay-theme', theme)
    } catch {
      /* La preferencia no es esencial. */
    }
  }, [theme])
  useEffect(() => {
    const media = matchMedia('(min-width: 768px)')
    const close = () => {
      if (media.matches) setMobileOpen(false)
    }
    media.addEventListener('change', close)
    return () => media.removeEventListener('change', close)
  }, [])
  const account = (
    <>
      <a
        className="nav-link"
        href={user ? '/perfil' : '/inicio-sesion'}
        aria-label={user ? 'Mi perfil' : 'Acceder a mi cuenta'}
      >
        <span className="collapsed-icon" aria-hidden="true">
          ♙
        </span>
        <span className="nav-label">
          {user ? 'Mi perfil' : 'Acceder a mi cuenta'}
        </span>
      </a>
      {user && (
        <button
          className="signout"
          onClick={onSignOut}
          aria-label="Cerrar sesión"
        >
          <span className="nav-label">Cerrar sesión</span>
          <span className="collapsed-icon" aria-hidden="true">
            ↪
          </span>
        </button>
      )}
    </>
  )
  function navigation(mobile = false) {
    return (
      <nav
        aria-label={mobile ? 'Navegación móvil' : 'Navegación principal'}
        onClick={() => {
          if (mobile) setMobileOpen(false)
        }}
      >
        <a
          className="nav-link"
          href="/"
          aria-label="Inicio"
          aria-current={route === '/' ? 'page' : undefined}
        >
          <span aria-hidden="true">⌂</span>
          <span className="nav-label">Inicio</span>
        </a>
        {modes.map((mode) => (
          <a
            className="nav-link"
            key={mode.name}
            href={`/modos/${mode.id}`}
            aria-current={mode.id === modeId ? 'page' : undefined}
            aria-label={mode.name}
          >
            <span aria-hidden="true">{mode.icon}</span>
            <span className="nav-label">{mode.name}</span>
          </a>
        ))}
        {(route !== '/' || mobile) && (
          <div className="account-nav">{account}</div>
        )}
      </nav>
    )
  }
  return (
    <div
      className={`app-layout ${collapsed ? 'collapsed' : ''} ${route === '/' ? 'home-layout' : ''}`}
    >
      <a href="#main" className="skip-link">
        Saltar al contenido
      </a>
      <aside className="sidebar">
        <a href="/" className="brand">
          <img src={collapsed ? compactLogo : logo} alt="QuizPlay — Inicio" />
        </a>
        <button
          className="fold secondary"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? 'Desplegar menú' : 'Plegar menú'}
          aria-expanded={!collapsed}
        >
          <span aria-hidden="true">{collapsed ? '›' : '‹'}</span>
          <span className="nav-label">Plegar menú</span>
        </button>
        {navigation()}
        {route === '/' && <div className="bottom-account">{account}</div>}
      </aside>
      <div className="page-column">
        <header className="topbar">
          <button
            className="mobile-menu icon-button"
            aria-label="Abrir menú"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
          >
            ≡
          </button>
          <a className="mobile-brand" href="/">
            <img src={logo} alt="QuizPlay — Inicio" />
          </a>
          <span className="breadcrumb">
            {route === '/'
              ? 'INICIO'
              : route === '/registro' || route === '/inicio-sesion'
                ? 'ACCESO A MI CUENTA'
                : modeId ? modes.find(m => m.id === modeId)?.name || 'EXPLORAR'
                  : route.startsWith('/cuestionarios/') ? 'FICHA DEL CUESTIONARIO'
                    : ['/perfil', '/editar-perfil'].includes(route) ? 'MI CUENTA' : 'QUIZPLAY'}
          </span>
          <button
            className="theme icon-button"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            aria-label={`Activar modo ${theme === 'light' ? 'oscuro' : 'claro'}`}
          >
            {theme === 'light' ? '☾' : '☼'}
          </button>
        </header>
        <main id="main" tabIndex={-1}>
          {children}
        </main>
      </div>
      {mobileOpen && (
        <Modal
          drawer
          title="Menú"
          onClose={() => setMobileOpen(false)}
          heading={
            <a
              className="drawer-brand"
              href="/"
              onClick={() => setMobileOpen(false)}
            >
              <img src={logo} alt="QuizPlay — Inicio" />
            </a>
          }
        >
          {navigation(true)}
        </Modal>
      )}
    </div>
  )
}
