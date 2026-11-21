import { useEffect, useRef, useState } from 'react'
import { deactivateUser, DeactivateUserError } from '../model/deactivate-user'

export default function DeactivateUserDialog({
  open = false,
  user,
  actor,
  resources,
  credentialsStore,
  onCancel,
  onDeactivated,
}) {
  const cancelRef = useRef(null)
  const [error, setError] = useState('')
  const [isSubmitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (open) cancelRef.current?.focus()
  }, [open])

  if (!open || !user) return null

  async function confirm() {
    setSubmitting(true)
    setError('')
    try {
      const updated = await deactivateUser({
        actor,
        targetUserId: user.id,
        expectedUpdatedAt: user.updatedAt,
        resources,
        credentialsStore,
        confirmed: true,
      })
      onDeactivated?.(updated)
    } catch (requestError) {
      setError(requestError instanceof DeactivateUserError ? requestError.message : 'Não foi possível desativar a conta.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="modal-shell" role="presentation">
      <section role="dialog" aria-modal="true" aria-labelledby="deactivate-title" aria-describedby="deactivate-description">
        <h2 id="deactivate-title">Desativar usuário?</h2>
        <p id="deactivate-description">A conta de {user.displayName} perderá o acesso, mas o histórico será preservado.</p>
        {error && <p className="feedback feedback--error" role="alert">{error}</p>}
        <button ref={cancelRef} className="button button--secondary" type="button" onClick={onCancel} disabled={isSubmitting}>Cancelar</button>
        <button className="button button--danger" type="button" onClick={confirm} disabled={isSubmitting}>{isSubmitting ? 'Desativando...' : 'Confirmar desativação'}</button>
      </section>
    </div>
  )
}
