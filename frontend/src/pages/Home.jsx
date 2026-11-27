import { modes } from '../data/sample.js'
import { CatalogNote, CatalogResults } from '../components/Catalog.jsx'
import { RetroTitle } from '../components/ui.jsx'
export default function Home({ user, onMode, query, onSearch, revision }) {
  return (
    <div className="home-page">
      <section className="home-hero">
        <RetroTitle>¿QUÉ VAS A JUGAR?</RetroTitle>
        <p className="home-description">
          Música, lugares y preguntas. Elegí un modo y explorá los
          cuestionarios.
        </p>
        <label className="sr-only" htmlFor="search">
          Buscar cuestionarios públicos
        </label>
        <input
          type="search"
          id="search"
          value={query}
          placeholder="Buscar cuestionarios"
          onChange={(event) => onSearch(event.target.value)}
        />
      </section>
      <h2>Elegí tu modo</h2>
      <div className="home-modes">
        {modes.map((mode) => (
          <article className="card home-mode" key={mode.name}>
            <span className="mode-icon" aria-hidden="true">
              {mode.icon}
            </span>
            <h3>{mode.name}</h3>
            <p className="muted">{mode.description}</p>
            <button
              className="primary"
              onClick={() => onMode(mode.name)}
              aria-label={`Explorar ${mode.name}`}
            >
              Explorar
            </button>
            <button
              className="mobile-mode-action"
              onClick={() => onMode(mode.name)}
              aria-label={`Explorar ${mode.name}`}
            >
              <span aria-hidden="true">›</span>
            </button>
          </article>
        ))}
      </div>
      <section className="home-catalog">
        <h2>{query ? 'Resultados de búsqueda' : 'Cuestionarios para explorar'}</h2>
        <CatalogNote />
        <CatalogResults key={`${query}-${revision}`} query={query} />
      </section>
      <a className="home-access" href={user ? '/perfil' : '/inicio-sesion'}>
        {user ? 'Mi perfil' : 'Acceder a mi cuenta'}
      </a>
    </div>
  )
}
