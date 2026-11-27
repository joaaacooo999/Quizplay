import { useState } from 'react'
import './panel.css'

const screens = { '/': 'Inicio', '/registro': 'Registro', '/inicio-sesion': 'Inicio de sesión',
  '/perfil': 'Perfil', '/editar-perfil': 'Editar perfil', '/modos/music': 'Explorar Music Quiz', '/modos/geo': 'Explorar Geo Quiz', '/modos/trivia': 'Explorar Trivia', '/cuestionarios/music-1': 'Ficha de cuestionario' }
const states = { normal: 'Normal', empty: 'Campos obligatorios', existing: 'Correo ya registrado',
  invalid: 'Credenciales inválidas', loading: 'Carga', success: 'Éxito', error: 'Error (reintentar)', 'catalog-empty': 'Catálogo vacío', 'action-error': 'Próxima interacción falla' }
const allowed = { '/': ['normal'], '/registro': ['normal', 'empty', 'existing', 'loading', 'success'],
  '/inicio-sesion': ['normal', 'empty', 'invalid', 'loading', 'success'],
  '/perfil': ['normal', 'loading'], '/editar-perfil': ['normal', 'loading', 'success', 'error'] }

export default function DevPanel({ route, state, user, onSelect, onAccount, onGuest, onReset }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function account() {
    setBusy(true)
    setError('')
    try { await onAccount() } catch (error) { setError(error.message) }
    finally { setBusy(false) }
  }
  const catalog = route.startsWith('/modos/') || route.startsWith('/cuestionarios/') || route === '/'
  const options = catalog ? ['normal', 'loading', 'error', ...(route.startsWith('/cuestionarios/') ? ['action-error'] : ['catalog-empty'])] : allowed[route] || ['normal']
  return (
    <details className="dev-panel">
      <summary>Probar la maqueta</summary>
      <fieldset disabled={busy}>
        <label htmlFor="demo-screen">Pantalla</label>
        <select id="demo-screen" value={route}
          onChange={(event) => onSelect(event.target.value, 'normal')}>
          {!screens[route] && <option value={route}>Vista actual</option>}
          {Object.entries(screens).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <label htmlFor="demo-state">Estado de muestra</label>
        <select id="demo-state" value={options.includes(state) ? state : 'normal'}
          disabled={(['/perfil', '/editar-perfil'].includes(route) && !user)}
          onChange={(event) => onSelect(route, event.target.value)}>
          {options.map((value) => <option key={value} value={value}>{states[value]}</option>)}
        </select>
        <p>Solo desarrollo · datos ficticios en memoria. Usá únicamente datos ficticios.
          Cuenta de prueba: <strong>luna@ejemplo.com / quizplay</strong>.</p>
        <p>Carga queda retenida hasta cambiar de estado o pantalla. Éxito ejecuta el formulario y vuelve al perfil.
          Para cargar o editar la muestra, primero abrí el perfil de prueba. En F04, Error falla una vez y permite reintentar; Próxima interacción falla no modifica datos.</p>
        <div className="actions">
          <button className="secondary" onClick={account}>Ver perfil de prueba</button>
          <button className="secondary" onClick={onGuest}>Volver a invitado</button>
          <button className="secondary" onClick={onReset}>Restablecer muestra</button>
        </div>
        {error && <p role="alert">{error}</p>}
      </fieldset>
    </details>
  )
}
