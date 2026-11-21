import { useEffect, useState } from 'react'
import { updateOwnProfile, UpdateOwnProfileError } from '../../../features/update-own-profile/model/update-own-profile'

export default function ProfileEditor({
  profile,
  actor,
  resources,
  onSaved,
}) {
  const [values, setValues] = useState({
    displayName: profile?.displayName ?? '',
    avatarUrl: profile?.avatarUrl ?? '',
    bio: profile?.bio ?? '',
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    setValues({
      displayName: profile?.displayName ?? '',
      avatarUrl: profile?.avatarUrl ?? '',
      bio: profile?.bio ?? '',
    })
  }, [profile])

  async function handleSubmit(event) {
    event.preventDefault()
    setIsSaving(true)
    setError('')
    setSuccess('')
    try {
      const updated = await updateOwnProfile({
        actor,
        userId: profile.id,
        patch: values,
        resources,
      })
      setSuccess('Perfil atualizado com sucesso.')
      onSaved?.(updated)
    } catch (requestError) {
      setError(
        requestError instanceof UpdateOwnProfileError
          ? requestError.message
          : 'Não foi possível atualizar o perfil.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form className="content-section profile-editor" onSubmit={handleSubmit} noValidate>
      <h2>Editar perfil</h2>
      <div className="field">
        <label htmlFor="profile-display-name">Nome de exibição</label>
        <input
          id="profile-display-name"
          value={values.displayName}
          maxLength={60}
          onChange={(event) => setValues({ ...values, displayName: event.target.value })}
          disabled={isSaving}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="profile-avatar-url">URL do avatar</label>
        <input
          id="profile-avatar-url"
          type="url"
          value={values.avatarUrl}
          onChange={(event) => setValues({ ...values, avatarUrl: event.target.value })}
          disabled={isSaving}
        />
      </div>
      <div className="field">
        <label htmlFor="profile-bio">Bio</label>
        <input
          id="profile-bio"
          value={values.bio}
          maxLength={280}
          onChange={(event) => setValues({ ...values, bio: event.target.value })}
          disabled={isSaving}
        />
      </div>
      <button className="button" type="submit" disabled={isSaving}>
        {isSaving ? 'Salvando...' : 'Salvar perfil'}
      </button>
      {error && <p className="feedback feedback--error" role="alert">{error}</p>}
      {success && <p className="feedback feedback--success" role="status">{success}</p>}
    </form>
  )
}
