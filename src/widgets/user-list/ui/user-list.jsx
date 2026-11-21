import { Link } from 'react-router-dom'
import { getAdminUserDetailsPath } from '../../../app/routes/paths'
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

export default function UserList({ users = [], selectedUserId = null }) {
  if (!Array.isArray(users) || users.length === 0) {
    return (
      <section className="content-section" aria-live="polite">
        <div className="empty-state">
          <h2>Nenhum usuário encontrado</h2>
          <p>Tente ajustar o termo de busca para localizar outra conta.</p>
        </div>
      </section>
    )
  }

  return (
    <section className="content-section" aria-labelledby="user-list-title">
      <header className="section-heading">
        <div>
          <p className="eyebrow">Resultados</p>
          <h2 id="user-list-title">Usuários</h2>
        </div>
      </header>

      <ul className="user-list" aria-label="Lista de usuários">
        {users.map((user) => {
          const isSelected = selectedUserId === user.id

          return (
            <li key={user.id} className={isSelected ? 'is-selected' : ''}>
              <Link to={getAdminUserDetailsPath(user.id)} className="user-list__item">
                <div>
                  <strong>{user.status === 'disabled' ? 'Usuário desativado' : user.displayName}</strong>
                  <p>{user.status === 'disabled' ? 'Perfil indisponível' : `@${user.username}`}</p>
                  <p>{user.status === 'disabled' ? 'Dados privados' : user.email}</p>
                </div>
                <div>
                  <p>
                    <UserStatusBadge status={user.status} />
                  </p>
                  <p>Papel: {user.role}</p>
                  <p>Criado em: {formatDate(user.createdAt)}</p>
                  <p>Atualizado em: {formatDate(user.updatedAt)}</p>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

