import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { routePaths } from '../../../app/routes/paths'
import LoginUserForm from '../../../features/login-user/ui/login-user-form'
import { jsonServerResources } from '../../../shared/api/json-server/resources'
import { authSessionGateway } from '../../../shared/lib/auth-session'
import { jsonServerCredentialsStore } from '../../../shared/api/json-server/auth-credentials'
import { useAuthSession } from '../../../shared/lib/use-auth-session'

function getRegistrationState(state) {
  if (!state || typeof state !== 'object') {
    return null
  }

  const registration = state.registration

  if (!registration || typeof registration !== 'object') {
    return null
  }

  return registration
}

export default function LoginPage({
  resources = jsonServerResources,
  credentialsStore = jsonServerCredentialsStore,
  sessionGateway = authSessionGateway,
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const { isLoading, isAuthenticated } = useAuthSession(sessionGateway)
  const registration = getRegistrationState(location.state)
  const identifier =
    typeof registration?.identifier === 'string' && registration.identifier.trim()
      ? registration.identifier.trim()
      : null
  const registrationMessage =
    typeof registration?.message === 'string' && registration.message.trim()
      ? registration.message.trim()
      : null

  if (!isLoading && isAuthenticated) {
    return <Navigate to={routePaths.profile} replace />
  }

  function handleLoggedIn(result) {
    navigate(result?.redirectTo ?? routePaths.profile, { replace: true })
  }

  return (
    <main className="page-shell">
      <header className="page-header">
        <p className="eyebrow">Acesso</p>
        <h1>Entrar na conta</h1>
        <p>Use seu identificador ou e-mail e a credencial criada no cadastro.</p>
      </header>

      {registrationMessage && (
        <p className="feedback feedback--success" role="status">
          {registrationMessage}
          {identifier ? ` (${identifier})` : ''}
        </p>
      )}

      <section className="content-section">
        <LoginUserForm
          resources={resources}
          credentialsStore={credentialsStore}
          sessionGateway={sessionGateway}
          onLoggedIn={handleLoggedIn}
        />
      </section>
    </main>
  )
}

