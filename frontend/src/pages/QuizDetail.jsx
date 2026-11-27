import { useCallback, useEffect, useRef, useState } from 'react'
import { catalogService } from '../services/catalogService.js'
import { useCatalogRequest } from '../hooks/useCatalogRequest.js'
import { CatalogNote, RequestState } from '../components/Catalog.jsx'
import { Modal, Notice, RetroTitle } from '../components/ui.jsx'

export default function QuizDetail({ id, user, onMode }) {
  const request = useCallback(signal => catalogService.detail(id, { signal }), [id])
  const state = useCatalogRequest(request)
  if (!state.data) return <><a className="back-link" href="/">← Explorar cuestionarios</a><RequestState {...state} /></>
  return <DetailContent initial={state.data} user={user} onMode={onMode} />
}
function DetailContent({ initial, user, onMode }) {
  const [quiz, setQuiz] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [comment, setComment] = useState('')
  const [report, setReport] = useState('')
  const [rating, setRating] = useState(initial.myRating || '')
  const [share, setShare] = useState('')
  const operation = useRef(null)
  const retryAction = useRef(null)
  useEffect(() => { onMode({ id: initial.id, modeId: initial.modeId }) }, [initial.id, initial.modeId, onMode])
  useEffect(() => () => operation.current?.abort(), [])
  useEffect(() => { document.title = `${quiz.title} · ${quiz.mode} · QuizPlay` }, [quiz.title, quiz.mode])
  async function act(action, value) {
    if (operation.current) return
    if (['save', 'comment', 'react', 'rate'].includes(action) && !user) { setDialog('account'); return }
    const controller = new AbortController()
    operation.current = controller
    setBusy(true); setFeedback(null)
    retryAction.current = () => act(action, value)
    try {
      const result = await catalogService.interact(quiz.id, action, value, { signal: controller.signal })
      if (controller.signal.aborted) return
      if (result.detail) setQuiz(result.detail)
      if (action === 'share') {
        setShare(new URL(result.path, location.origin).href); setDialog('share')
      } else if (action === 'play') {
        setDialog('play')
      } else {
        setFeedback({ kind: 'success', text: result.message })
        if (action === 'comment') setComment('')
        if (action === 'report') { setReport(''); setDialog(null) }
      }
    } catch (error) {
      if (!controller.signal.aborted) setFeedback({ kind: 'error', text: error.message })
    } finally {
      if (!controller.signal.aborted) { operation.current = null; setBusy(false) }
    }
  }
  function close() {
    operation.current?.abort(); operation.current = null
    setBusy(false); setDialog(null); setFeedback(null)
  }
  async function copy() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(share)
      setFeedback({ kind: 'success', text: 'Enlace copiado.' })
    } catch { setFeedback({ kind: 'info', text: 'No se pudo copiar automáticamente. Seleccioná el enlace y copialo manualmente.' }) }
  }
  const status = <>
    {busy && <Notice kind="loading" title="Procesando acción…" />}
    {feedback && <Notice kind={feedback.kind} title={feedback.text}>{feedback.kind === 'error' && <button className="secondary" disabled={busy} onClick={() => retryAction.current?.()}>Reintentar acción</button>}</Notice>}
  </>
  return <div className="quiz-detail">
    <nav className="detail-nav" aria-label="Ubicación del cuestionario"><a href="/">Inicio</a><span> / </span><a href={`/modos/${quiz.modeId}`}>{quiz.mode}</a><span> / </span><a href={`/modos/${quiz.modeId}?categoria=${quiz.categoryId}`}>{quiz.category}</a></nav>
    <section className="card detail-hero">
      <img className="detail-cover" src={quiz.cover} alt={`Portada de ejemplo de ${quiz.title}`} />
      <div className="detail-intro">
        <p className="accent">{quiz.mode} · {quiz.category}</p>
        <RetroTitle>{quiz.title.toUpperCase()}</RetroTitle>
        {quiz.description ? <p>{quiz.description}</p> : <p className="muted">Sin descripción.</p>}
        <p className="muted">Por {quiz.author}</p>
        <p className="muted">Creado el {new Date(quiz.createdAt).toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' })}</p>
        {user && <p className="played-badge">{quiz.played ? '✓ Ya jugaste este cuestionario' : 'Todavía no jugaste este cuestionario'}</p>}
      </div>
    </section>
    <dl className="quiz-stats">
      <div><dt>Partidas finalizadas</dt><dd>{quiz.finishedCount}</dd></div>
      <div><dt>Valoración media</dt><dd>{quiz.ratingMean === null ? 'Sin valoraciones' : `★ ${quiz.ratingMean.toLocaleString('es-AR', { maximumFractionDigits: 2 })} / 5`}</dd><p>{quiz.ratingCount} valoraciones</p></div>
    </dl>
    <div className="actions quiz-actions">
      <button className="primary" disabled={busy} onClick={() => act('play')}>Jugar</button>
      <button className="secondary" disabled={busy} aria-pressed={quiz.saved} onClick={() => act('save')}>{quiz.saved ? 'Retirar de guardados' : 'Guardar'}</button>
      <button className="secondary" disabled={busy} onClick={() => act('share')}>Compartir</button>
      <button className="secondary" disabled={busy} onClick={() => { setFeedback(null); setDialog('report') }}>Reportar</button>
      {user && <a className="secondary" href="/perfil">Mis guardados</a>}
    </div>
    {!dialog && status}
    <CatalogNote />
    <section className="card padded quiz-community">
      <h2>Tu opinión</h2>
      {!user && <p className="muted">Para guardar, comentar, reaccionar y valorar necesitás <a href="/inicio-sesion">iniciar sesión</a>. Explorar, compartir y reportar están disponibles como invitado.</p>}
      <div className="reactions" aria-label="Reacciones">{quiz.reactions.map(r => <button className="secondary" key={r.emoji} aria-label={`Reaccionar ${r.emoji}`} aria-pressed={r.selected} disabled={busy} onClick={() => act('react', r.emoji)}>{r.emoji} <span>{r.count}</span></button>)}</div>
      <form onSubmit={e => { e.preventDefault(); act('rate', Number(rating)) }}>
        <label htmlFor="rating">Tu valoración {quiz.myRating ? `(guardada: ${quiz.myRating} de 5)` : '(de 1 a 5 estrellas)'}</label>
        <div className="rating-actions"><select id="rating" value={rating} onChange={e => setRating(e.target.value)} disabled={busy}><option value="">Elegí las estrellas</option>{[1, 2, 3, 4, 5].map(n => <option value={n} key={n}>{'★'.repeat(n)} · {n} de 5</option>)}</select><button className="secondary" disabled={busy}>Valorar</button></div>
      </form>
      <h2>Comentarios · {quiz.comments.length}</h2>
      {quiz.comments.length ? <ul className="comments">{quiz.comments.map(c => <li key={c.id}><strong>{c.author}</strong><p>{c.text}</p></li>)}</ul> : <p className="muted">Todavía no hay comentarios. Podés ser la primera persona en comentar.</p>}
      <form onSubmit={e => { e.preventDefault(); act('comment', comment) }}>
        <label htmlFor="comment">Tu comentario</label><textarea id="comment" rows="3" value={comment} onChange={e => setComment(e.target.value)} disabled={busy} />
        <button className="primary" disabled={busy}>Comentar</button>
      </form>
    </section>
    {dialog && <Modal compact title={{ account: 'Necesitás iniciar sesión', share: 'Compartir cuestionario', report: 'Reportar un problema', play: 'Partidas pendientes de implementación' }[dialog]} onClose={close}>
      {dialog === 'account' && <><p>Esta acción se asocia a tu cuenta. Iniciá sesión para continuar.</p><a className="primary" href="/inicio-sesion">Iniciar sesión</a></>}
      {dialog === 'play' && <p>Las partidas todavía no están implementadas en esta etapa. No se creó ninguna partida ni se modificó tu actividad. El contenido público estará disponible también para invitados.</p>}
      {dialog === 'share' && <><label htmlFor="share-link">Enlace directo a esta ficha</label><input id="share-link" readOnly value={share} onFocus={e => e.target.select()} /><button className="primary" onClick={copy}>Copiar enlace</button></>}
      {dialog === 'report' && <form onSubmit={e => { e.preventDefault(); act('report', report) }}><p>{quiz.title} · {quiz.mode}</p><p className="muted">Cuestionario: {quiz.id}. El reporte conserva este contexto.</p><label htmlFor="report">Describí el problema</label><textarea id="report" rows="4" value={report} onChange={e => setReport(e.target.value)} disabled={busy} /><p className="muted">Reporte simulado; no se envía a un administrador.</p><button className="primary" disabled={busy}>Enviar reporte</button></form>}
      {status}
    </Modal>}
  </div>
}
