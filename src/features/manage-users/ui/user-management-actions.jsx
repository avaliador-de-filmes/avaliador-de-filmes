import { useState } from 'react'
import { updateManagedUser, ManageUsersError } from '../model/manage-users'
import DeactivateUserDialog from '../../deactivate-user/ui/deactivate-user-dialog'

export default function UserManagementActions({
  user,
  actor,
  resources,
  onSaved,
  onDeactivated,
}) {
  const [values, setValues] = useState({
    username: user?.username ?? '',
    displayName: user?.displayName ?? '',
    email: user?.email ?? '',
    avatarUrl: user?.avatarUrl ?? '',
    bio: user?.bio ?? '',
  })
  const [message, setMessage] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isDialogOpen, setDialogOpen] = useState(false)

  if (!user) return null

  async function save(event) {
    event.preventDefault()
    setMessage('')
    setIsSaving(true)
    try {
      const updated = await updateManagedUser({
        actor,
        userId: user.id,
        patch: values,
        expectedUpdatedAt: user.updatedAt,
        resources,
      })
      setMessage('Usuário atualizado com sucesso.')
      onSaved?.(updated)
    } catch (error) {
      setMessage(error instanceof ManageUsersError ? error.message : 'Não foi possível atualizar o usuário.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className="content-section" aria-labelledby="management-actions-title">
      <h2 id="management-actions-title">Ações administrativas</h2>
      <form onSubmit={save} noValidate>
        {[
          ['username', 'Identificador'],
          ['displayName', 'Nome de exibição'],
          ['email', 'E-mail'],
          ['avatarUrl', 'URL do avatar'],
        ].map(([field, label]) => (
          <div className="field" key={field}>
            <label htmlFor={`managed-${field}`}>{label}</label>
            <input
              id={`managed-${field}`}
              type={field === 'email' ? 'email' : field === 'avatarUrl' ? 'url' : 'text'}
              value={values[field]}
              onChange={(event) => setValues({ ...values, [field]: event.target.value })}
              disabled={isSaving}
              required={field !== 'avatarUrl'}
            />
          </div>
        ))}
        <div className="field">
          <label htmlFor="managed-bio">Bio</label>
          <textarea id="managed-bio" maxLength={280} value={values.bio} onChange={(event) => setValues({ ...values, bio: event.target.value })} disabled={isSaving} />
        </div>
        <button className="button" type="submit" disabled={isSaving}>{isSaving ? 'Salvando...' : 'Salvar alterações'}</button>
        {user.status === 'active' && user.id !== actor?.userId && (
          <button className="button button--danger" type="button" onClick={() => setDialogOpen(true)} disabled={isSaving}>
            Desativar usuário
          </button>
        )}
        {message && <p className="feedback" role="status">{message}</p>}
      </form>
      <DeactivateUserDialog
        open={isDialogOpen}
        user={user}
        actor={actor}
        resources={resources}
        onCancel={() => setDialogOpen(false)}
        onDeactivated={(updated) => { setDialogOpen(false); onDeactivated?.(updated) }}
      />
    </section>
  )
}
