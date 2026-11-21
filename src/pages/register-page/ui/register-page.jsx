import { useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { routePaths } from '../../../app/routes/paths'
import RegisterUserForm from '../../../features/register-user/ui/register-user-form'
import { jsonServerResources } from '../../../shared/api/json-server/resources'
import { authSessionGateway } from '../../../shared/lib/auth-session'
import { jsonServerCredentialsStore } from '../../../shared/api/json-server/auth-credentials'

export default function RegisterPage({
  resources = jsonServerResources,
  credentialsStore = jsonServerCredentialsStore,
  sessionGateway = authSessionGateway,
  registerUserUseCase,
}) {
  const navigate = useNavigate()

  const handleRegistered = useCallback(
    (result) => {
      navigate(routePaths.login, {
        state: result?.redirectState ?? null,
      })
    },
    [navigate],
  )

  return (
    <main className="page-shell">
      <header className="page-header">
        <p className="eyebrow">Cadastro público</p>
        <h1>Criar sua conta</h1>
        <p>
          Crie sua identidade na comunidade para acessar o login e continuar no
          seu perfil.
        </p>
      </header>

      <section className="content-section" aria-label="Formulário de cadastro">
        <RegisterUserForm
          resources={resources}
          credentialsStore={credentialsStore}
          sessionGateway={sessionGateway}
          registerUserUseCase={registerUserUseCase}
          onRegistered={handleRegistered}
        />
      </section>

      <section className="content-section">
        <p className="feedback">
          Cadastro público é o único fluxo de criação de conta nesta feature.
          Não existe criação administrativa de usuários.
        </p>
        <p>
          Já possui conta?{' '}
          <Link className="text-link" to={routePaths.login}>
            Ir para o login
          </Link>
          .
        </p>
      </section>
    </main>
  )
}

