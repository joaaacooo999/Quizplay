import { useEffect, useRef, useState } from 'react'
import { accountService } from '../services/index.js'
import { Avatar, Field, Notice, RetroTitle } from '../components/ui.jsx'
import { GuestProfile } from './Profile.jsx'

export default function EditProfile({ onUpdate, demo }) {
  const [profile, setProfile] = useState(undefined)
  const [name, setName] = useState('')
  const [photo, setPhoto] = useState(null)
  const [error, setError] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [status, setStatus] = useState('reading')
  const [decoding, setDecoding] = useState(false)
  const form = useRef(null)
  const submittedDemo = useRef(false)
  useEffect(() => {
    if (profile && demo?.autoSubmit && !submittedDemo.current) {
      submittedDemo.current = true
      form.current.requestSubmit()
    }
  }, [profile, demo])
  const request = useRef(null),
    fileInput = useRef(null),
    imageVersion = useRef(0)
  useEffect(() => {
    const controller = new AbortController()
    request.current = controller
    const imageGeneration = imageVersion
    accountService
      .readProfile({ signal: controller.signal })
      .then((data) => {
        setProfile(data)
        setName(demo?.autoSubmit ? demo.name : data?.name || '')
        setPhoto(data?.photo || null)
        setStatus('idle')
        request.current = null
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setError(error.message)
          setStatus('idle')
        }
      })
    return () => {
      controller.abort()
      request.current?.abort()
      imageGeneration.current++
    }
  }, [demo])
  async function choosePhoto(event) {
    const file = event.target.files?.[0]
    if (!file) return
    const version = ++imageVersion.current
    setPhotoError('')
    setDecoding(true)
    setStatus('idle')
    try {
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = () => reject(new Error('No se pudo leer'))
        reader.readAsDataURL(file)
      })
      // Validar decodificación real, sin mínimos/máximos inventados ni transformar el original.
      const image = new Image()
      image.src = data
      await image.decode()
      if (version === imageVersion.current) setPhoto(data)
    } catch {
      if (version === imageVersion.current)
        setPhotoError(
          'No pudimos abrir esa imagen. Elegí otra foto e intentá de nuevo.',
        )
    } finally {
      if (version === imageVersion.current) setDecoding(false)
      event.target.value = ''
    }
  }
  async function save(event) {
    event.preventDefault()
    if (request.current || decoding) return
    if (name.trim() === profile.name && photo === profile.photo) {
      onUpdate(profile, 'No realizaste cambios')
      return
    }
    const controller = new AbortController()
    request.current = controller
    setStatus('saving')
    setError('')
    try {
      const updated = await accountService.updateProfile(
        { name: name.trim(), photo },
        { signal: controller.signal },
      )
      if (controller.signal.aborted) return
      setProfile(updated)
      onUpdate(updated, 'Cambios guardados')
    } catch (error) {
      if (error.name !== 'AbortError') {
        setError(error.message)
        setStatus('idle')
      }
    } finally {
      if (request.current === controller) request.current = null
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
        <form ref={form} onSubmit={save} aria-busy={busy || decoding}>
          <div className="photo-field">
            <span>Foto de perfil</span>
            <Avatar profile={profile} photo={photo} />
            <button
              className="secondary"
              type="button"
              onClick={() => fileInput.current.click()}
              disabled={busy || decoding}
            >
              Cambiar foto
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              aria-label="Seleccionar foto de perfil"
              onChange={choosePhoto}
              disabled={busy}
            />
            {decoding && <p role="status">Abriendo imagen…</p>}
            {photoError && (
              <p className="field-error" role="alert">
                {photoError}
              </p>
            )}
          </div>
          <Field
            id="username"
            label="Nombre de usuario"
            autoComplete="nickname"
            value={name}
            disabled={busy}
            onChange={(e) => {
              setName(e.target.value)
              setStatus('idle')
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
