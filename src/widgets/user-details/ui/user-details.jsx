import UserAvatar from '../../../entities/user/ui/user-avatar'
import UserStatusBadge from '../../../entities/user/ui/user-status-badge'

function formatDate(value) {
  if (typeof value !== 'string') {
    return '—'
  }

  const parsed = new Date(value)

  if (Number.isNaN(parsed.getTime())) {
    return '—'
  }

  return parsed.toLocaleString('pt-BR')
}

export default function UserDetails({ user = null }) {
  if (!user) {
    return (
      <section className="content-section" aria-live="polite">
        <h2>Detalhes do usuário</h2>
        <p>Selecione um usuário na lista para visualizar detalhes.</p>
      </section>
    )
  }

  const isDisabled = user.status === 'disabled'
  return (
    <section className="content-section" aria-labelledby="user-details-title">
      <header className="section-heading">
        <div>
          <p className="eyebrow">Detalhes</p>
          <h2 id="user-details-title">{isDisabled ? 'Usuário desativado' : user.displayName}</h2>
        </div>
      </header>

      <p>
        {isDisabled ? (
          <p aria-label="Avatar indisponível para usuário desativado">Avatar indisponível</p>
        ) : (
          <UserAvatar user={user} size="lg" />
        )}
      </p>

      <dl>
        <div>
          <dt>Identificador</dt>
            <dd>{isDisabled ? 'Indisponível' : `@${user.username}`}</dd>
        </div>
        <div>
          <dt>E-mail</dt>
            <dd>{isDisabled ? 'Indisponível' : user.email}</dd>
        </div>
        {Object.prototype.hasOwnProperty.call(user, 'status') && (
          <div>
            <dt>Status</dt>
            <dd>
              <UserStatusBadge status={user.status} />
            </dd>
          </div>
        )}
        {Object.prototype.hasOwnProperty.call(user, 'role') && (
          <div>
            <dt>Papel</dt>
            <dd>{user.role}</dd>
          </div>
        )}
        {Object.prototype.hasOwnProperty.call(user, 'createdAt') && (
          <div>
            <dt>Criado em</dt>
            <dd>{formatDate(user.createdAt)}</dd>
          </div>
        )}
        {Object.prototype.hasOwnProperty.call(user, 'updatedAt') && (
          <div>
            <dt>Atualizado em</dt>
            <dd>{formatDate(user.updatedAt)}</dd>
          </div>
        )}
        {Object.prototype.hasOwnProperty.call(user, 'bio') && (
          <div>
            <dt>Bio</dt>
            <dd>{isDisabled ? 'Indisponível' : user.bio || 'Sem bio informada.'}</dd>
          </div>
        )}
      </dl>
    </section>
  )
}

