import { useId, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { routePaths } from '../../../app/routes/paths'
import { jsonServerResources } from '../../../shared/api/json-server/resources'
import { authSessionGateway } from '../../../shared/lib/auth-session'
import { jsonServerCredentialsStore } from '../../../shared/api/json-server/auth-credentials'
import {
  loginUser,
  LoginUserError,
} from '../model/login-user'

const INITIAL_VALUES = Object.freeze({
  identifier: '',
  credential: '',
})

function buildInputIds(prefix) {
  return {
    identifier: `${prefix}-identifier`,
    identifierError: `${prefix}-identifier-error`,
    credential: `${prefix}-credential`,
    credentialError: `${prefix}-credential-error`,
  }
}

export default function LoginUserForm({
  resources = jsonServerResources,
  credentialsStore = jsonServerCredentialsStore,
  sessionGateway = authSessionGateway,
  loginUserUseCase = loginUser,
  onLoggedIn,
}) {
  const formId = useId()
  const ids = useMemo(() => buildInputIds(formId), [formId])
  const formRef = useRef(null)
  const [values, setValues] = useState(INITIAL_VALUES)
  const [fieldErrors, setFieldErrors] = useState({})
  const [feedback, setFeedback] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  function setValue(field, value) {
    setValues((current) => ({
      ...current,
      [field]: value,
    }))

    setFieldErrors((current) => {
      if (!current[field]) {
        return current
      }

      const next = { ...current }
      delete next[field]
      return next
    })

    setFeedback(null)
  }

  function focusFirstError(errors = {}) {
    if (errors.identifier) {
      formRef.current?.querySelector(`#${ids.identifier}`)?.focus()
      return
    }

    if (errors.credential) {
      formRef.current?.querySelector(`#${ids.credential}`)?.focus()
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setIsSubmitting(true)
    setFeedback(null)

    try {
      const result = await loginUserUseCase({
        payload: values,
        resources,
        credentialsStore,
        sessionGateway,
      })

      setFieldErrors({})

      if (typeof onLoggedIn === 'function') {
        onLoggedIn(result)
      }
    } catch (error) {
      if (error instanceof LoginUserError) {
        const errors = error.fieldErrors ?? {}
        setFieldErrors(errors)
        setFeedback({
          type: 'error',
          message: error.message,
        })
        focusFirstError(errors)
      } else {
        setFeedback({
          type: 'error',
          message: 'Não foi possível concluir o login agora.',
        })
      }
    } finally {
      setIsSubmitting(false)
      setValues((current) => ({
        ...current,
        credential: '',
      }))
    }
  }

  return (
    <form ref={formRef} className="login-user-form" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor={ids.identifier}>Identificador ou e-mail</label>
        <input
          id={ids.identifier}
          type="text"
          autoComplete="username"
          value={values.identifier}
          onChange={(event) => setValue('identifier', event.target.value)}
          disabled={isSubmitting}
          required
          aria-required="true"
          aria-invalid={fieldErrors.identifier ? 'true' : 'false'}
          aria-describedby={fieldErrors.identifier ? ids.identifierError : undefined}
        />
        {fieldErrors.identifier && (
          <p id={ids.identifierError} className="feedback feedback--error" role="alert">
            {fieldErrors.identifier}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor={ids.credential}>Credencial</label>
        <input
          id={ids.credential}
          type="password"
          autoComplete="current-password"
          value={values.credential}
          onChange={(event) => setValue('credential', event.target.value)}
          disabled={isSubmitting}
          required
          aria-required="true"
          aria-invalid={fieldErrors.credential ? 'true' : 'false'}
          aria-describedby={fieldErrors.credential ? ids.credentialError : undefined}
        />
        {fieldErrors.credential && (
          <p id={ids.credentialError} className="feedback feedback--error" role="alert">
            {fieldErrors.credential}
          </p>
        )}
      </div>

      <button type="submit" className="button" disabled={isSubmitting}>
        {isSubmitting ? 'Entrando...' : 'Entrar'}
      </button>

      {feedback && (
        <p
          className={`feedback ${
            feedback.type === 'success' ? 'feedback--success' : 'feedback--error'
          }`}
          role={feedback.type === 'success' ? 'status' : 'alert'}
          aria-live={feedback.type === 'success' ? 'polite' : 'assertive'}
        >
          {feedback.message}
        </p>
      )}

      <p>
        Ainda não tem conta?{' '}
        <Link className="text-link" to={routePaths.register}>
          Criar conta
        </Link>
        .
      </p>
    </form>
  )
}

