import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { accountService } from '../services/index.js'
import { normalizeProfileName, requiredProfileName } from '../services/accountValidation.js'
import { profilePhotoAccept, profilePhotoRequirements, readProfilePhoto } from '../services/profilePhoto.js'
import { Avatar, Field, Notice, RetroTitle } from '../components/ui.jsx'
import { GuestProfile } from './Profile.jsx'

export default function EditProfile({ onUpdate, demo, editGuardRef }) {
  const [profile, setProfile] = useState(undefined)
  const [name, setName] = useState('')
  const [photo, setPhoto] = useState(null)
  const [error, setError] = useState('')
  const [nameError, setNameError] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [status, setStatus] = useState('reading')
  const [decoding, setDecoding] = useState(false)
  const [editedDemo, setEditedDemo] = useState(false)
  const form = useRef(null)
  const nameInput = useRef(null)
  const fileInput = useRef(null)
  const saveRequest = useRef(null)
  const photoRequest = useRef(null)
  const submittedDemo = useRef(false)
  const normalizedName = normalizeProfileName(name)
  const hasChanges = !!profile && (
    normalizedName !== normalizeProfileName(profile.name) || photo !== profile.photo
  )
  // Los escenarios automáticos pueden cambiarse entre sí hasta que el usuario edite el borrador.
  const dirty = hasChanges && (!demo?.autoSubmit || editedDemo)

  const cancelSave = useCallback(() => {
    if (!saveRequest.current) return
    saveRequest.current.abort()
    saveRequest.current = null
    setStatus('idle')
  }, [])
  const leave = useCallback(() => {
    cancelSave()
    if (photoRequest.current) {
      photoRequest.current.abort()
      photoRequest.current = null
      setDecoding(false)
    }
  }, [cancelSave])
  useLayoutEffect(() => {
    editGuardRef.current = { dirty, cancelSave, leave }
    return () => { editGuardRef.current = null }
  }, [editGuardRef, dirty, cancelSave, leave])
  useEffect(() => {
    if (!dirty) return
    const beforeUnload = event => {
      if (!editGuardRef.current?.dirty) return
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', beforeUnload)
    return () => window.removeEventListener('beforeunload', beforeUnload)
  }, [dirty, editGuardRef])
  useEffect(() => {
    window.addEventListener('pagehide', leave)
    return () => window.removeEventListener('pagehide', leave)
  }, [leave])
  useEffect(() => {
    if (nameError) nameInput.current?.focus()
  }, [nameError])
  useEffect(() => {
    if (profile && demo?.autoSubmit && !submittedDemo.current) {
      submittedDemo.current = true
      form.current.requestSubmit()
    }
  }, [profile, demo])
  useEffect(() => {
    const controller = new AbortController()
    accountService
      .readProfile({ signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return
        setProfile(data)
        setName(demo?.autoSubmit ? demo.name : data?.name || '')
        setPhoto(data?.photo || null)
        setStatus('idle')
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setError(error.message)
          setStatus('idle')
        }
      })
    return () => {
      controller.abort()
      saveRequest.current?.abort()
      photoRequest.current?.abort()
    }
  }, [demo])
  async function choosePhoto(event) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    photoRequest.current?.abort()
    const controller = new AbortController()
    photoRequest.current = controller
    setEditedDemo(true)
    setPhotoError('')
    setDecoding(true)
    try {
      const data = await readProfilePhoto(file, controller.signal)
      if (!controller.signal.aborted) setPhoto(data)
    } catch (error) {
      if (!controller.signal.aborted) setPhotoError(error.message)
    } finally {
      if (!controller.signal.aborted) {
        photoRequest.current = null
        setDecoding(false)
      }
    }
  }
  async function save(event) {
    event.preventDefault()
    if (saveRequest.current || photoRequest.current) return
    if (!normalizedName) {
      setNameError(requiredProfileName)
      nameInput.current.focus()
      return
    }
    if (!hasChanges) {
      onUpdate(profile, 'No realizaste cambios')
      return
    }
    const controller = new AbortController()
    saveRequest.current = controller
    setStatus('saving')
    setError('')
    try {
      const updated = await accountService.updateProfile(
        { name: normalizedName, photo },
        { signal: controller.signal },
      )
      if (controller.signal.aborted) return
      editGuardRef.current = null
      setProfile(updated)
      onUpdate(updated, 'Cambios guardados')
    } catch (error) {
      if (!controller.signal.aborted) {
        if (error.field === 'username') setNameError(error.message)
        else setError(error.message)
        setStatus('idle')
      }
    } finally {
      if (saveRequest.current === controller) saveRequest.current = null
    }
  }
  if (status === 'reading')
    return (
      <Notice kind="loading" title="Carga del perfil">
        Estamos consultando tus datos.
      </Notice>
    )
  if (profile === null) return <GuestProfile />
  if (!profile)
    return (
      <Notice kind="error" title={error || 'No se pudo cargar tu perfil.'}>
        <a href="/perfil">Volver al perfil</a>
      </Notice>
    )
  const busy = status === 'saving'
  return (
    <>
      <a className="back-link" href="/perfil">
        ‹ Mi perfil
      </a>
      <section className="card edit-card">
        <RetroTitle>EDITAR PERFIL</RetroTitle>
        <p className="muted intro">
          Elegí tu foto y el nombre con el que participás.
        </p>
        {profile.fixture && (
          <p className="accent fixture-note">
            Datos de prueba · {profile.name}
          </p>
        )}
        <form ref={form} onSubmit={save} noValidate aria-busy={busy || decoding}>
          <div className="photo-field">
            <span>Foto de perfil</span>
            <Avatar name={name} photo={photo} />
            <button
              className="secondary"
              type="button"
              onClick={() => fileInput.current.click()}
              disabled={busy || decoding}
              aria-describedby={photoError ? 'photo-hint photo-error' : 'photo-hint'}
            >
              Cambiar foto
            </button>
            <input
              ref={fileInput}
              type="file"
              accept={profilePhotoAccept}
              className="sr-only"
              tabIndex={-1}
              aria-label="Seleccionar foto de perfil"
              aria-describedby="photo-hint"
              onChange={choosePhoto}
              disabled={busy}
            />
            <p id="photo-hint" className="muted field-hint">{profilePhotoRequirements}</p>
            {decoding && <p role="status">Abriendo imagen…</p>}
            {photoError && (
              <p id="photo-error" className="field-error" role="alert">
                {photoError}
              </p>
            )}
          </div>
          <Field
            id="username"
            ref={nameInput}
            label="Nombre de usuario"
            autoComplete="nickname"
            value={name}
            required
            error={nameError}
            disabled={busy}
            onChange={(e) => {
              setName(e.target.value)
              setEditedDemo(true)
              setNameError('')
            }}
          />
          {error && <Notice kind="error" title={error} />}
          {busy && (
            <Notice kind="loading" title="Guardado de perfil">
              Estamos guardando tu foto y tu nombre. Esperá la confirmación.
            </Notice>
          )}
          <div className="actions">
            <button
              className="primary"
              disabled={busy || decoding}
              type="submit"
            >
              {busy ? 'Guardando…' : 'Guardar cambios'}
            </button>
            <a className="secondary" href="/perfil">
              Cancelar
            </a>
          </div>
        </form>
      </section>
    </>
  )
}
