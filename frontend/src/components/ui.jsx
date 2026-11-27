import { useEffect, useRef } from 'react'

// Press Start 2P reduce el cuerpo de algunas mayúsculas acentuadas.
// Componer la letra base y el acento conserva su tamaño y el nombre accesible original.
export function RetroTitle({ children, as: Tag = 'h1', className = '' }) {
  return (
    <Tag className={`retro ${className}`} aria-label={children}>
      <span aria-hidden="true">
        {children.split(' ').map((word, wordIndex) => (
          <span key={wordIndex}>
            {wordIndex > 0 && ' '}
            <span className="retro-word">
              {[...word].map((char, i) =>
                /[ÁÉÍÓÚ]/.test(char) ? (
                  <span className="accented" key={i}>
                    {char.normalize('NFD')[0]}
                    <span className="acute" />
                  </span>
                ) : (
                  char
                ),
              )}
            </span>
          </span>
        ))}
      </span>
    </Tag>
  )
}
export function Avatar({ profile, photo = profile?.photo, name = profile?.name }) {
  const displayName = name?.trim()
  return (
    <div className="avatar">
      {photo ? (
        <img src={photo} alt={displayName ? `Foto de ${displayName}` : 'Foto de perfil'} />
      ) : (
        <span role="img" aria-label="Sin foto de perfil">
          ♙
        </span>
      )}
    </div>
  )
}
export function Field({ label, error, hint, id, ...props }) {
  const description = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={description || undefined}
        {...props}
      />
      {hint && <p id={`${id}-hint`} className="muted field-hint">{hint}</p>}
      {error && (
        <div id={`${id}-error`} className="field-error" role="alert">
          {Array.isArray(error) ? error.map(message => <div key={message}>{message}</div>) : error}
        </div>
      )}
    </div>
  )
}
export function Notice({ title, children, kind = 'success' }) {
  return (
    <div
      className={`notice ${kind}`}
      role={kind === 'error' ? 'alert' : 'status'}
    >
      <strong>
        {kind === 'loading' && <span className="spinner" aria-hidden="true" />}
        {title}
      </strong>
      {children && <div>{children}</div>}
    </div>
  )
}
export function GuestNote() {
  return (
    <div className="guest-note">
      <p>Invitado — sin perfil persistente</p>
      <p className="muted">
        Podés jugar contenido público. Sin cuenta no hay historial persistente
        asociado, reanudación, comentarios, cuestionarios guardados ni rachas.
      </p>
    </div>
  )
}
let openDialogs = 0
let previousOverflow

export function Modal({ title, onClose, children, drawer = false, heading, compact = false, showClose = true, describedBy }) {
  const ref = useRef(null)
  useEffect(() => {
    const previous = document.activeElement,
      dialog = ref.current
    if (openDialogs++ === 0) {
      previousOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }
    dialog.showModal()
    return () => {
      dialog.close()
      if (--openDialogs === 0) document.body.style.overflow = previousOverflow
      previous?.focus()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={drawer ? 'drawer' : `modal ${compact ? 'compact-modal' : ''}`}
      aria-label={title}
      aria-describedby={describedBy}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Tab') return
        const items = [
          ...event.currentTarget.querySelectorAll(
            'button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex="0"]',
          ),
        ].filter((el) => el.getClientRects().length)
        const first = items[0],
          last = items.at(-1)
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last?.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first?.focus()
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const r = event.currentTarget.getBoundingClientRect()
          if (
            event.clientX < r.left ||
            event.clientX > r.right ||
            event.clientY < r.top ||
            event.clientY > r.bottom
          )
            onClose()
        }
      }}
    >
      <div className="dialog-heading">
        {heading || <h2>{title}</h2>}
        {showClose && (
          <button className="secondary" onClick={onClose} autoFocus>
            Cerrar ×
          </button>
        )}
      </div>
      {children}
    </dialog>
  )
}
export function HelpButton({ topic, onHelp, label }) {
  return (
    <button
      className="help"
      onClick={() => onHelp(topic)}
      aria-label={`Ayuda: ${label}`}
    >
      ?
    </button>
  )
}
export function Carousel({ children, label, className = '' }) {
  const ref = useRef(null)
  function move(direction) {
    const el = ref.current
    el.scrollBy({
      left:
        direction * (el.firstElementChild.getBoundingClientRect().width + 16),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    })
  }
  return (
    <>
      <div
        className={`carousel ${className}`}
        ref={ref}
        aria-label={label}
        role="region"
        tabIndex={0}
      >
        {children}
      </div>
      <div className="carousel-controls">
        <span>Deslizá para ver más</span>
        <button
          onClick={() => move(-1)}
          aria-label={`${label}: tarjeta anterior`}
        >
          ‹
        </button>
        <button
          onClick={() => move(1)}
          aria-label={`${label}: tarjeta siguiente`}
        >
          ›
        </button>
      </div>
    </>
  )
}
