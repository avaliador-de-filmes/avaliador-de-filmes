import { useId, useMemo, useRef, useState } from 'react'
import { jsonServerResources } from '../../../shared/api/json-server/resources'
import { authSessionGateway } from '../../../shared/lib/auth-session'
import { jsonServerCredentialsStore } from '../../../shared/api/json-server/auth-credentials'
import {
  getRegistrationFieldConstraints,
  registerUser,
  RegisterUserError,
} from '../model/register-user'

const FIELD_ORDER = Object.freeze([
  'displayName',
  'username',
  'email',
  'avatarUrl',
  'bio',
  'credential',
  'credentialConfirmation',
])

const INITIAL_FORM = Object.freeze({
  displayName: '',
  username: '',
  email: '',
  avatarUrl: '',
  bio: '',
  credential: '',
  credentialConfirmation: '',
})

const CONSTRAINTS = getRegistrationFieldConstraints()

function buildInputIds(prefix) {
  return FIELD_ORDER.reduce((acc, field) => {
    acc[field] = `${prefix}-${field}`
    acc[`${field}Error`] = `${prefix}-${field}-error`
    return acc
  }, {})
}

function firstErrorField(fieldErrors = {}) {
  return FIELD_ORDER.find((field) => Boolean(fieldErrors[field])) ?? null
}

export default function RegisterUserForm({
  resources = jsonServerResources,
  credentialsStore = jsonServerCredentialsStore,
  sessionGateway = authSessionGateway,
  registerUserUseCase = registerUser,
  onRegistered,
}) {
  const formId = useId()
  const formRef = useRef(null)
  const ids = useMemo(() => buildInputIds(formId), [formId])
  const [values, setValues] = useState(INITIAL_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)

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

  function focusFirstError(errors) {
    const field = firstErrorField(errors)

    if (!field) {
      return
    }

    const element = formRef.current?.querySelector(`#${ids[field]}`)
    element?.focus()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setIsSubmitting(true)
    setFeedback(null)

    try {
      const result = await registerUserUseCase({
        payload: values,
        resources,
        credentialsStore,
        sessionGateway,
      })

      setFieldErrors({})
      setFeedback({
        type: 'success',
        message: 'Conta criada com sucesso. Encaminhando para o login...',
      })

      if (typeof onRegistered === 'function') {
        onRegistered(result)
      }
    } catch (error) {
      if (error instanceof RegisterUserError) {
        setFieldErrors(error.fieldErrors ?? {})
        setFeedback({
          type: 'error',
          message:
            error.message ?? 'Não foi possível concluir o cadastro neste momento.',
        })
        focusFirstError(error.fieldErrors ?? {})
      } else {
        setFeedback({
          type: 'error',
          message: 'Não foi possível concluir o cadastro neste momento.',
        })
      }
    } finally {
      setIsSubmitting(false)
      setValues((current) => ({
        ...current,
        credential: '',
        credentialConfirmation: '',
      }))
    }
  }

  return (
    <form ref={formRef} className="register-user-form" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor={ids.displayName}>Nome de exibição</label>
        <input
          id={ids.displayName}
          type="text"
          value={values.displayName}
          onChange={(event) => setValue('displayName', event.target.value)}
          disabled={isSubmitting}
          autoComplete="name"
          required
          maxLength={CONSTRAINTS.displayNameMax}
          aria-required="true"
          aria-invalid={fieldErrors.displayName ? 'true' : 'false'}
          aria-describedby={
            fieldErrors.displayName ? ids.displayNameError : undefined
          }
        />
        {fieldErrors.displayName && (
          <p id={ids.displayNameError} className="feedback feedback--error" role="alert">
            {fieldErrors.displayName}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor={ids.username}>Identificador</label>
        <input
          id={ids.username}
          type="text"
          value={values.username}
          onChange={(event) => setValue('username', event.target.value)}
          disabled={isSubmitting}
          autoComplete="username"
          required
          minLength={CONSTRAINTS.usernameMin}
          maxLength={CONSTRAINTS.usernameMax}
          aria-required="true"
          aria-invalid={fieldErrors.username ? 'true' : 'false'}
          aria-describedby={fieldErrors.username ? ids.usernameError : undefined}
        />
        {fieldErrors.username && (
          <p id={ids.usernameError} className="feedback feedback--error" role="alert">
            {fieldErrors.username}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor={ids.email}>E-mail</label>
        <input
          id={ids.email}
          type="email"
          value={values.email}
          onChange={(event) => setValue('email', event.target.value)}
          disabled={isSubmitting}
          autoComplete="email"
          required
          aria-required="true"
          aria-invalid={fieldErrors.email ? 'true' : 'false'}
          aria-describedby={fieldErrors.email ? ids.emailError : undefined}
        />
        {fieldErrors.email && (
          <p id={ids.emailError} className="feedback feedback--error" role="alert">
            {fieldErrors.email}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor={ids.avatarUrl}>URL do avatar (opcional)</label>
        <input
          id={ids.avatarUrl}
          type="url"
          value={values.avatarUrl}
          onChange={(event) => setValue('avatarUrl', event.target.value)}
          disabled={isSubmitting}
          autoComplete="url"
          placeholder="https://exemplo.com/avatar.png"
          aria-invalid={fieldErrors.avatarUrl ? 'true' : 'false'}
          aria-describedby={fieldErrors.avatarUrl ? ids.avatarUrlError : undefined}
        />
        {fieldErrors.avatarUrl && (
          <p id={ids.avatarUrlError} className="feedback feedback--error" role="alert">
            {fieldErrors.avatarUrl}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor={ids.bio}>Bio (opcional)</label>
        <textarea
          id={ids.bio}
          value={values.bio}
          onChange={(event) => setValue('bio', event.target.value)}
          disabled={isSubmitting}
          maxLength={CONSTRAINTS.bioMax}
          aria-invalid={fieldErrors.bio ? 'true' : 'false'}
          aria-describedby={fieldErrors.bio ? ids.bioError : undefined}
        />
        {fieldErrors.bio && (
          <p id={ids.bioError} className="feedback feedback--error" role="alert">
            {fieldErrors.bio}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor={ids.credential}>Credencial</label>
        <input
          id={ids.credential}
          type="password"
          value={values.credential}
          onChange={(event) => setValue('credential', event.target.value)}
          disabled={isSubmitting}
          autoComplete="new-password"
          required
          minLength={CONSTRAINTS.credentialMin}
          maxLength={CONSTRAINTS.credentialMax}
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

      <div className="field">
        <label htmlFor={ids.credentialConfirmation}>Confirmar credencial</label>
        <input
          id={ids.credentialConfirmation}
          type="password"
          value={values.credentialConfirmation}
          onChange={(event) =>
            setValue('credentialConfirmation', event.target.value)
          }
          disabled={isSubmitting}
          autoComplete="new-password"
          required
          minLength={CONSTRAINTS.credentialMin}
          maxLength={CONSTRAINTS.credentialMax}
          aria-required="true"
          aria-invalid={fieldErrors.credentialConfirmation ? 'true' : 'false'}
          aria-describedby={
            fieldErrors.credentialConfirmation
              ? ids.credentialConfirmationError
              : undefined
          }
        />
        {fieldErrors.credentialConfirmation && (
          <p
            id={ids.credentialConfirmationError}
            className="feedback feedback--error"
            role="alert"
          >
            {fieldErrors.credentialConfirmation}
          </p>
        )}
      </div>

      <button type="submit" className="button" disabled={isSubmitting}>
        {isSubmitting ? 'Criando conta...' : 'Criar conta'}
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
    </form>
  )
}

