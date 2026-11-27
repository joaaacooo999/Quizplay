import { catalogModes } from '../data/catalog.js'
import { RetroTitle } from '../components/ui.jsx'
import { CatalogNote, CatalogResults } from '../components/Catalog.jsx'
export default function Explore({ modeId, search, onSearch, revision }) {
  const mode = catalogModes.find(item => item.id === modeId)
  const params = new URLSearchParams(search), query = params.get('q') || '', categoryId = params.get('categoria') || ''
  if (!mode) return <section className="card padded"><h1>Modo no disponible</h1><a href="/">Volver al inicio</a></section>
  const categoryLink = id => {
    const next = new URLSearchParams()
    if (id) next.set('categoria', id)
    if (query) next.set('q', query)
    return `/modos/${modeId}${next.size ? `?${next}` : ''}`
  }
  return <div className="catalog-page">
    <a className="back-link" href="/">← Inicio</a>
    <header className={`card catalog-hero mode-${modeId}`}>
      <span className="mode-icon" aria-hidden="true">{mode.icon}</span>
      <RetroTitle>{mode.name.toUpperCase()}</RetroTitle>
      <p>Elegí una categoría y encontrá tu próximo cuestionario.</p>
      <label htmlFor="mode-search">Buscar cuestionarios en {mode.name}</label>
      <input id="mode-search" type="search" value={query} placeholder={`Buscar en ${mode.name}`} onChange={e => onSearch(e.target.value)} />
    </header>
    <nav className="categories" aria-label={`Categorías de ${mode.name}`}>
      <a className="secondary" href={categoryLink('')} aria-current={!categoryId ? 'page' : undefined}>Todas</a>
      {mode.categories.map(category => <a className="secondary" key={category.id} href={categoryLink(category.id)} aria-current={categoryId === category.id ? 'page' : undefined}>{category.name}</a>)}
    </nav>
    <CatalogNote />
    <CatalogResults key={`${modeId}-${categoryId}-${query}-${revision}`} modeId={modeId} categoryId={categoryId} query={query} />
  </div>
}
