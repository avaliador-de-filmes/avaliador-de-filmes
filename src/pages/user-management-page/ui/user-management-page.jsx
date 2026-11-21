import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { routePaths } from '../../../app/routes/paths'
import { JsonServerClientError } from '../../../shared/api/json-server/client'
import { jsonServerResources } from '../../../shared/api/json-server/resources'
import { authSessionGateway } from '../../../shared/lib/auth-session'
import { useAuthSession } from '../../../shared/lib/use-auth-session'
import UserDetails from '../../../widgets/user-details/ui/user-details'
import UserList from '../../../widgets/user-list/ui/user-list'
import UserSearch from '../../../widgets/user-search/ui/user-search'
import UserManagementActions from '../../../features/manage-users/ui/user-management-actions'

function buildActor({ isAuthenticated, user, userId }) {
  return {
    isAuthenticated,
    user,
    userId,
    role: user?.role ?? null,
  }
}

export default function UserManagementPage({
  resources = jsonServerResources,
  sessionGateway = authSessionGateway,
}) {
  const params = useParams()
  const routeUserId = params.userId ?? null
  const {
    isLoading: isSessionLoading,
    isAuthenticated,
    user,
    userId,
  } = useAuthSession(sessionGateway)
  const actor = useMemo(
    () => buildActor({ isAuthenticated, user, userId }),
    [isAuthenticated, user, userId],
  )

  const [searchTerm, setSearchTerm] = useState('')
  const [users, setUsers] = useState([])
  const [selectedUser, setSelectedUser] = useState(null)
  const [isLoadingList, setIsLoadingList] = useState(true)
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (isSessionLoading || !isAuthenticated) {
      return
    }

    let active = true
    setIsLoadingList(true)
    setErrorMessage('')

    resources.users
      .searchForActor({
        actor,
        term: searchTerm,
      })
      .then((result) => {
        if (!active) {
          return
        }

        setUsers(Array.isArray(result) ? result : [])
      })
      .catch((error) => {
        if (!active) {
          return
        }

        if (error instanceof JsonServerClientError && error.code === 'UNAUTHORIZED') {
          setErrorMessage(
            'Você não possui permissão para consultar a lista administrativa.',
          )
          setUsers([])
          return
        }

        setErrorMessage('Não foi possível carregar os usuários no momento.')
        setUsers([])
      })
      .finally(() => {
        if (active) {
          setIsLoadingList(false)
        }
      })

    return () => {
      active = false
    }
  }, [actor, isAuthenticated, isSessionLoading, resources, searchTerm])

  useEffect(() => {
    if (isSessionLoading || !isAuthenticated || users.length === 0) {
      setSelectedUser(null)
      return
    }

    const targetId = routeUserId || users[0]?.id

    if (!targetId) {
      setSelectedUser(null)
      return
    }

    let active = true
    setIsLoadingDetail(true)

    resources.users
      .getByIdForActor({
        actor,
        id: targetId,
      })
      .then((detail) => {
        if (active) {
          setSelectedUser(detail)
        }
      })
      .catch(() => {
        if (active) {
          setSelectedUser(null)
        }
      })
      .finally(() => {
        if (active) {
          setIsLoadingDetail(false)
        }
      })

    return () => {
      active = false
    }
  }, [actor, isAuthenticated, isSessionLoading, resources, routeUserId, users])

  if (isSessionLoading) {
    return (
      <main className="page-shell">
        <p role="status">Carregando sessão...</p>
      </main>
    )
  }

  if (!isAuthenticated) {
    return (
      <main className="page-shell">
        <div className="feedback feedback--warning" role="alert">
          Acesso administrativo disponível apenas para operadores autenticados.
        </div>
        <p>
          <Link className="text-link" to={routePaths.login}>
            Ir para login
          </Link>
        </p>
      </main>
    )
  }

  return (
    <main className="page-shell">
      <header className="page-header">
        <p className="eyebrow">Gestão de usuários</p>
        <h1>Painel administrativo</h1>
        <p>Consulte usuários por nome, identificador ou e-mail.</p>
      </header>

      <UserSearch
        initialTerm={searchTerm}
        isLoading={isLoadingList}
        resultCount={users.length}
        onSearch={(term) => setSearchTerm(typeof term === 'string' ? term : '')}
      />

      {errorMessage && (
        <p className="feedback feedback--error" role="alert">
          {errorMessage}
        </p>
      )}

      {isLoadingList ? (
        <p role="status">Carregando lista de usuários...</p>
      ) : (
        <UserList users={users} selectedUserId={selectedUser?.id ?? routeUserId} />
      )}

      {isLoadingDetail ? (
        <p role="status">Carregando detalhes do usuário...</p>
      ) : (
        <UserDetails user={selectedUser} />
      )}

      {selectedUser && (
        <UserManagementActions
          user={selectedUser}
          actor={actor}
          resources={resources}
          onSaved={(updated) => {
            setSelectedUser(updated)
            setUsers((current) =>
              current.map((item) => (item.id === updated.id ? updated : item)),
            )
          }}
          onDeactivated={(updated) => {
            setSelectedUser(updated)
            setUsers((current) =>
              current.map((item) => (item.id === updated.id ? updated : item)),
            )
          }}
        />
      )}
    </main>
  )
}

