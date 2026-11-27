import { useEffect, useRef, useState } from 'react'
import { accountService } from '../services/index.js'
import { getPasswordErrors, passwordRequirements } from '../services/accountValidation.js'
import { Field, GuestNote, Notice, RetroTitle } from '../components/ui.jsx'
export default function Access({ register = false, onSignIn, demo }) {
  const [values, setValues] = useState(demo?.autoSubmit ? demo.values : { email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle')
  const form = useRef(null)
  useEffect(() => {
    if (!demo?.autoSubmit) return
    const timer = setTimeout(() => form.current?.requestSubmit(), 0)
    return () => clearTimeout(timer)
  }, [demo])
  const request = useRef(null)
  useEffect(() => () => request.current?.abort(), [])
  async function submit(event) {
    event.preventDefault()
    if (request.current) return
    const next = {}
    if (!values.email.trim()) next.email = 'Ingresá tu correo electrónico.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()))
      next.email = 'Ingresá un correo electrónico válido.'
    if (register) {
      const passwordErrors = getPasswordErrors(values.password)
      if (passwordErrors.length) next.password = passwordErrors
    } else if (!values.password) next.password = 'Ingresá tu contraseña.'
    setErrors(next)
    if (Object.keys(next).length) {
      document.getElementById(Object.keys(next)[0]).focus()
      return
    }
    const controller = new AbortController()
    request.current = controller
    setStatus('loading')
    try {
      const profile = await accountService[register ? 'register' : 'signIn'](
        values,
        { signal: controller.signal },
      )
      if (controller.signal.aborted) return
      onSignIn(profile)
    } catch (error) {
      if (error.name === 'AbortError') return
      setErrors({ [error.field || 'form']: error.message })
      setStatus('idle')
      document.getElementById(error.field || 'email')?.focus()
    } finally {
      if (request.current === controller) request.current = null
    }
  }
  function change(field, value) {
    setValues({ ...values, [field]: value })
    setErrors({ ...errors, [field]: undefined, form: undefined })
  }
  return (
    <section className="card access-card">
      <RetroTitle>{register ? 'CREÁ TU CUENTA' : 'INICIÁ SESIÓN'}</RetroTitle>
      <p className="muted intro">
        {register
          ? 'Tu actividad, tus cuestionarios y tus rachas en un solo perfil.'
          : 'Volvé a tu perfil y consultá tu actividad.'}
      </p>
      <form ref={form} noValidate onSubmit={submit} aria-busy={status === 'loading'}>
        <Field
          id="email"
          label="Correo electrónico"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          placeholder="nombre@correo.com"
          value={values.email}
          error={errors.email}
          onChange={(e) => change('email', e.target.value)}
          disabled={status !== 'idle'}
        />
        <Field
          id="password"
          label="Contraseña"
          type="password"
          autoComplete={register ? 'new-password' : 'current-password'}
          required
          placeholder="Ingresá tu contraseña"
          value={values.password}
          hint={register ? passwordRequirements : undefined}
          error={errors.password}
          onChange={(e) => change('password', e.target.value)}
          disabled={status !== 'idle'}
        />
        {errors.form && <Notice kind="error" title={errors.form} />}
        {status === 'loading' && (
          <Notice
            kind="loading"
            title={register ? 'Registro en curso' : 'Ingreso en curso'}
          >
            {register
              ? 'Estamos creando tu cuenta. Esperá la confirmación.'
              : 'Estamos validando tus credenciales. Todavía no ingresaste.'}
          </Notice>
        )}
          <button
            type="submit"
            className="primary full"
            disabled={status === 'loading'}
          >
            {status === 'loading'
              ? register
                ? 'Registrando…'
                : 'Ingresando…'
              : register
                ? 'Registrarme'
                : 'Iniciar sesión'}
          </button>
      </form>
      <div className="access-switch">
        {register ? '¿Ya tenés una cuenta?' : '¿Todavía no tenés una cuenta?'}
        <a href={register ? '/inicio-sesion' : '/registro'}>
          {register ? 'Iniciar sesión' : 'Registrarme'}
        </a>
      </div>
      <GuestNote />
    </section>
  )
}
