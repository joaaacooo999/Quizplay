import { useCallback } from 'react'
import { catalogService } from '../services/catalogService.js'
import { quizPath } from '../services/mockCatalogService.js'
import { useCatalogRequest } from '../hooks/useCatalogRequest.js'
import { Notice } from './ui.jsx'

export function CatalogNote() {
  return <p className="catalog-note muted">Catálogo y categorías ficticios. Simulación en memoria: los cambios se pierden al recargar. Referencia de actividad: 08/10/2026 (UTC−3).</p>
}
export function RequestState({ loading, error, retry }) {
  if (loading) return <Notice kind="loading" title="Cargando cuestionarios…"><span aria-busy="true">Consultando el catálogo de ejemplo.</span></Notice>
  if (error) return <Notice kind="error" title={error}><button className="secondary" onClick={retry}>Reintentar</button></Notice>
  return null
}
export function QuizGrid({ items, metric }) {
  return <div className="catalog-grid">{items.map(item => <a className="card sample-card catalog-card" href={quizPath(item.id)} key={item.id}>
    <img className="catalog-cover" src={item.cover} alt={`Portada de ejemplo de ${item.title}`} />
    <strong>{item.title}</strong>
    <small className="muted">{item.mode} · {item.category}</small>
    {metric && <small className="accent">{metric === 'recent' ? `Incorporado: ${new Date(item.addedAt).toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' })}` : metric === 'popular' ? `${item.finishedCount} partidas finalizadas` : metric === 'trending' ? `${item.trendingCount} finalizadas en 7 días` : 'Destacado de ejemplo'}</small>}
  </a>)}</div>
}
export function CatalogResults({ modeId, categoryId = '', query = '' }) {
  const request = useCallback(signal => catalogService.explore({ modeId, categoryId, query }, { signal }), [modeId, categoryId, query])
  const state = useCatalogRequest(request)
  if (!state.data) return <RequestState {...state} />
  const { items, sections } = state.data
  if (!items.length) return <Notice kind="info" title={query.trim() ? 'No encontramos cuestionarios con esa búsqueda.' : 'Todavía no hay cuestionarios en esta selección.'}>Probá otra categoría o búsqueda.</Notice>
  if (!modeId) return <><p role="status" className="result-count">{items.length} cuestionarios públicos de ejemplo</p><QuizGrid items={items} /></>
  return <><p role="status" className="result-count">{items.length} cuestionarios en esta selección</p>{sections.map(section => <section className="catalog-section" key={section.id} aria-labelledby={`section-${section.id}`}>
    <h2 id={`section-${section.id}`}>{section.title}</h2><p className="muted">{section.description}</p>
    {section.items.length ? <QuizGrid items={section.items} metric={section.id} /> : <p className="empty-section">Todavía no hay destacados para esta selección.</p>}
  </section>)}</>
}
export function SavedQuizzes() {
  const request = useCallback(signal => catalogService.saved({ signal }), [])
  const state = useCatalogRequest(request)
  return <section className="saved-quizzes"><h2>Mis guardados</h2><CatalogNote />
    {!state.data ? <RequestState {...state} /> : state.data.length ? <QuizGrid items={state.data} /> : <p>No guardaste cuestionarios todavía. Podés hacerlo desde una ficha.</p>}
  </section>
}
