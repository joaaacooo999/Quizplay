import { useEffect, useState } from 'react'
import { accountService } from '../services/index.js'
import { SavedQuizzes } from '../components/Catalog.jsx'
import { modes } from '../data/sample.js'
const { activity, collections, history, results } = import.meta.env.DEV
  ? await import('../development/profileSample.js')
  : { activity: [], collections: [], history: [], results: [] }
import {
  Avatar,
  Carousel,
  GuestNote,
  HelpButton,
  Notice,
  RetroTitle,
} from '../components/ui.jsx'

export function GuestProfile() {
  return (
    <>
      <RetroTitle>MI PERFIL</RetroTitle>
      <section className="card padded">
        <h2>Invitado · sin perfil persistente</h2>
        <p>Iniciá sesión para consultar el perfil de tu cuenta.</p>
        <div className="actions">
          <a className="primary" href="/inicio-sesion">
            Iniciar sesión
          </a>
          <a className="secondary" href="/registro">
            Registrarme
          </a>
        </div>
        <GuestNote />
        <a href="/">Explorar modos públicos</a>
      </section>
    </>
  )
}
function CompactSection({ title, children, className = '' }) {
  const [open, setOpen] = useState(
    () => matchMedia('(min-width: 768px)').matches,
  )
  useEffect(() => {
    const media = matchMedia('(min-width: 768px)')
    const change = () => setOpen(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  return (
    <details
      className={`card compact-section ${className}`}
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>{title}</summary>
      <div className="compact-content">{children}</div>
    </details>
  )
}
function ResultRows({ rows }) {
  return rows.map(([mode, detail, last, best]) => (
    <div className="result-row" key={detail}>
      <div>
        <strong>{mode}</strong>
        <span className="muted">{detail}</span>
      </div>
      <p>
        <span className="mobile-label">Último: </span>
        {last}
      </p>
      <p className="accent">
        <span className="mobile-label">Mejor: </span>
        {best}
      </p>
    </div>
  ))
}
export default function Profile({ onHelp }) {
  const [profile, setProfile] = useState(undefined)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    accountService
      .readProfile({ signal: controller.signal })
      .then(setProfile)
      .catch((error) => {
        if (error.name !== 'AbortError') setError(error.message)
      })
    return () => controller.abort()
  }, [attempt])
  if (error)
    return (
      <Notice kind="error" title={error}>
        <button
          onClick={() => {
            setError('')
            setAttempt(attempt + 1)
          }}
        >
          Reintentar
        </button>
      </Notice>
    )
  if (profile === undefined)
    return (
      <>
        <RetroTitle>MI PERFIL</RetroTitle>
        <Notice kind="loading" title="Carga del perfil">
          <p aria-busy="true">
            Estamos consultando tus datos. La actividad aún no se muestra.
          </p>
        </Notice>
      </>
    )
  if (!profile) return <GuestProfile />
  return (
    <div className="profile-page">
      <RetroTitle>MI PERFIL</RetroTitle>
      <section className="card profile-head">
        <Avatar profile={profile} />
        <div>
          <h3>{profile.name || 'Sin nombre'}</h3>
          <p className="accent">
            {profile.fixture
              ? 'Datos de prueba · foto, usuario y actividad'
              : 'Tu cuenta · sin partidas registradas'}
          </p>
          <p className="muted">
            {profile.fixture && 'Actividad al 08/10/2026 · '}Zona horaria:{' '}
            {profile.timezone}
          </p>
        </div>
        <a className="primary" href="/editar-perfil">
          Editar perfil
        </a>
      </section>
      {!(import.meta.env.DEV && profile.fixture) ? (
        <section className="card padded">
          <h2>Tu actividad</h2>
          <p>
            Todavía no hay partidas, rachas ni creaciones para esta cuenta.
          </p>
          <a href="/">Explorar modos</a>
        </section>
      ) : (
        <>
          <Carousel label="Rachas" className="streaks">
            <article className="card streak">
              <div className="section-heading">
                <h3>◎ Racha global</h3>
                <HelpButton
                  topic="global"
                  label="Racha global"
                  onHelp={onHelp}
                />
              </div>
              <div className="numbers">
                <span className="accent">
                  4 días<small>Actual</small>
                </span>
                <span>
                  12 días<small>Mejor histórica</small>
                </span>
              </div>
              <p className="accent">08/10/2026: 2/3 modos · falta Trivia</p>
              <progress
                value="2"
                max="3"
                aria-label="Racha global: 2 de 3 modos"
              />
              <p>✓ Music Quiz · ✓ Geo Quiz · ○ Trivia pendiente</p>
              <p className="muted">
                Completá Music Quiz, Geo Quiz y Trivia el mismo día. Los
                desafíos musicales del sistema también cuentan para Music Quiz.
              </p>
            </article>
            <article className="card streak">
              <div className="section-heading">
                <h3>♪ Racha musical exclusiva</h3>
                <HelpButton
                  topic="musical"
                  label="Racha musical exclusiva"
                  onHelp={onHelp}
                />
              </div>
              <div className="numbers">
                <span className="accent">
                  6 días<small>Actual</small>
                </span>
                <span>
                  15 días<small>Mejor histórica</small>
                </span>
              </div>
              <p className="success-text">
                08/10/2026: completada · reconocimiento diario
              </p>
              <progress
                value="1"
                max="1"
                aria-label="Racha musical completada"
              />
              <p className="muted">
                Completá el nivel diario de reconocimiento o un desafío de
                comparaciones independiente. Los quizzes de la comunidad no
                cuentan para esta racha.
              </p>
            </article>
          </Carousel>
          <p className="profile-explanation muted">
            Se cuentan actividades terminadas, incluso con errores o derrota;
            las inconclusas no cuentan. Cada racha aumenta como máximo un día
            por fecha local. La mejor racha y el historial se conservan aunque
            se corte la actual.
          </p>
          <div className="section-heading">
            <div>
              <h2>Actividad y distribución</h2>
              <p className="muted">
                36 partidas terminadas · últimos 30 días de la muestra
              </p>
            </div>
            <HelpButton
              topic="activity"
              label="Actividad y distribución"
              onHelp={onHelp}
            />
          </div>
          <Carousel label="Actividad por modo" className="activity-cards">
            {modes.map((mode, i) => (
              <article className="card activity-card" key={mode.name}>
                <span className="mode-icon" aria-hidden="true">
                  {mode.icon}
                </span>
                <h3>{mode.name}</h3>
                {activity[i].map((line) => (
                  <p className="muted" key={line}>
                    {line}
                  </p>
                ))}
              </article>
            ))}
          </Carousel>
          <section className="card results">
            <div className="section-heading">
              <h2>Resultados comparables</h2>
              <HelpButton
                topic="results"
                label="Resultados comparables"
                onHelp={onHelp}
              />
            </div>
            <p className="muted">
              Último y mejor resultado dentro del mismo modo, modalidad y
              formato. No se suman puntajes entre modos.
            </p>
            <div className="desktop-results">
              <div className="result-row table-heading">
                <span>MODO · MODALIDAD / FORMATO</span>
                <span>ÚLTIMO</span>
                <span>MEJOR</span>
              </div>
              <ResultRows rows={results} />
            </div>
            <div className="mobile-results">
              {modes.map((mode) => (
                <details key={mode.name}>
                  <summary>{mode.name}</summary>
                  <ResultRows
                    rows={results.filter((row) => row[0].startsWith(mode.name))}
                  />
                </details>
              ))}
            </div>
          </section>
          <div className="collections">
            {collections.filter(collection => collection.title !== 'Guardados').map((collection) => (
              <CompactSection
                key={collection.title}
                title={`${collection.title} · ${collection.items.length}`}
              >
                <ul>
                  {collection.items.map(([title, detail]) => (
                    <li key={title}>
                      {title}
                      <small className="muted">{detail}</small>
                    </li>
                  ))}
                </ul>
              </CompactSection>
            ))}
          </div>
          <CompactSection title="Actividad histórica" className="history">
            <p className="muted">
              Datos de prueba · últimas fechas · las rachas no reemplazan el
              historial.
            </p>
            {history.map(([date, copy, status]) => (
              <article className="history-entry" key={date}>
                <strong>{date}</strong>
                <p className="muted">{copy}</p>
                <p className="accent">{status}</p>
              </article>
            ))}
            <details>
              <summary>Ver partidas de ejemplo</summary>
              <article className="history-entry">
                <strong>08/10/2026 · Capitales del sur</strong>
                <p>
                  Geo Quiz · Ubicación · finalizada · 5 rondas · 18.450/30.000
                  puntos · duración 06:10.
                </p>
              </article>
              <article className="history-entry">
                <strong>08/10/2026 · Cultura general</strong>
                <p>
                  Trivia · cuatro alternativas · pendiente · 3/10 preguntas ·
                  220 puntos provisionales · duración parcial 01:05.
                </p>
                <small>Excluida de la distribución y las rachas.</small>
              </article>
              <article className="history-entry">
                <strong>05/10/2026 · Rock de acá</strong>
                <p>
                  Music Quiz · reconocimiento · descartada · 2/10 canciones ·
                  140 puntos provisionales · duración 01:40.
                </p>
                <small>Excluida de las métricas de partidas finalizadas.</small>
              </article>
            </details>
          </CompactSection>
        </>
      )}
      <div id="guardados"><SavedQuizzes /></div>
    </div>
  )
}
