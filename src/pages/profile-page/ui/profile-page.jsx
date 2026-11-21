import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { routePaths } from '../../../app/routes/paths'
import { isOperatorRole } from '../../../entities/user/model/user-role'
import UserAvatar from '../../../entities/user/ui/user-avatar'
import { JsonServerClientError } from '../../../shared/api/json-server/client'
import { jsonServerResources } from '../../../shared/api/json-server/resources'
import { authSessionGateway } from '../../../shared/lib/auth-session'
import { useAuthSession } from '../../../shared/lib/use-auth-session'
import ProfileEditor from '../../../widgets/profile-editor/ui/profile-editor'

function buildActor({ isAuthenticated, user, userId }) {
  return {
    isAuthenticated,
    user,
    userId,
    role: user?.role ?? null,
  }
}

export default function ProfilePage({
  resources = jsonServerResources,
  sessionGateway = authSessionGateway,
}) {
  const {
    isLoading: isSessionLoading,
    isAuthenticated,
    user,
    userId,
    error,
  } = useAuthSession(sessionGateway)
  const actor = useMemo(
    () => buildActor({ isAuthenticated, user, userId }),
    [isAuthenticated, user, userId],
  )

  const [profile, setProfile] = useState(null)
  const [isLoadingProfile, setIsLoadingProfile] = useState(true)
  const [profileError, setProfileError] = useState('')

  useEffect(() => {
    if (isSessionLoading || !isAuthenticated || !userId) {
      return
    }

    let active = true
    setIsLoadingProfile(true)
    setProfileError('')

    resources.users
      .getByIdForActor({
        actor,
        id: userId,
      })
      .then((result) => {
        if (active) {
          setProfile(result)
        }
      })
      .catch((requestError) => {
        if (!active) {
          return
        }

        if (
          requestError instanceof JsonServerClientError &&
          requestError.code === 'UNAUTHORIZED'
        ) {
          setProfileError('Não foi possível consultar os dados do perfil.')
          return
        }

        setProfileError('Não foi possível carregar o perfil no momento.')
      })
      .finally(() => {
        if (active) {
          setIsLoadingProfile(false)
        }
      })

    return () => {
      active = false
    }
  }, [actor, isAuthenticated, isSessionLoading, resources, userId])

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
        <p className="feedback feedback--warning" role="alert">
          Você precisa entrar para acessar o perfil.
        </p>
        <p>
          <Link className="text-link" to={routePaths.login}>
            Ir para login
          </Link>
        </p>
      </main>
    )
  }

  if (error) {
    return (
      <main className="page-shell">
        <p className="feedback feedback--error" role="alert">
          Não foi possível carregar a sessão do perfil.
        </p>
      </main>
    )
  }

  return (
    <main className="page-shell">
      <header className="page-header">
        <p className="eyebrow">Perfil</p>
        <h1>Seu perfil</h1>
        <p>Consulte os dados da sua conta autenticada.</p>
      </header>

      {isLoadingProfile ? (
        <p role="status">Carregando dados do perfil...</p>
      ) : null}

      {profileError ? (
        <p className="feedback feedback--error" role="alert">
          {profileError}
        </p>
      ) : null}

      {profile && (
        <section className="content-section" aria-labelledby="profile-summary-title">
          <header className="section-heading">
            <div>
              <p className="eyebrow">Conta</p>
              <h2 id="profile-summary-title">{profile.displayName}</h2>
            </div>
          </header>

          <p>
            <UserAvatar user={profile} size="lg" />
          </p>

          <dl>
            <div>
              <dt>Identificador</dt>
              <dd>@{profile.username}</dd>
            </div>
            <div>
              <dt>E-mail</dt>
              <dd>{profile.email}</dd>
            </div>
            <div>
              <dt>Bio</dt>
              <dd>{profile.bio || 'Sem bio informada.'}</dd>
            </div>
          </dl>
        </section>
      )}

      {profile && (
        <ProfileEditor
          profile={profile}
          actor={actor}
          resources={resources}
          onSaved={setProfile}
        />
      )}

      {isOperatorRole(user?.role) ? (
        <section className="content-section">
          <p>
            Como operador, você pode acessar a consulta administrativa em{' '}
            <Link className="text-link" to={routePaths.adminUsers}>
              /admin/users
            </Link>
            .
          </p>
        </section>
      ) : (
        <section className="content-section">
          <p className="feedback">
            A listagem administrativa de usuários fica disponível apenas para
            operadores autorizados.
          </p>
        </section>
      )}
    </main>
  )
}
