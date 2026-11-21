import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import LoginPage from '../../src/pages/login-page/ui/login-page'
import RegisterPage from '../../src/pages/register-page/ui/register-page'

function normalizeIdentity(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

function createInMemoryDependencies(seedUsers = []) {
  const state = {
    users: [...seedUsers],
    credentialsByUserId: new Map(),
  }

  const resources = {
    users: {
      async list() {
        return state.users.map((user) => ({ ...user }))
      },
      async create(payload) {
        const record = {
          id: `u_${state.users.length + 1}`,
          username: normalizeIdentity(payload.username),
          displayName: payload.displayName?.trim(),
          email: normalizeIdentity(payload.email),
          avatarUrl: payload.avatarUrl ?? null,
          bio: payload.bio ?? null,
          status: 'active',
          role: 'user',
          createdAt: '2026-11-21T12:00:00.000Z',
          updatedAt: '2026-11-21T12:00:00.000Z',
        }

        state.users.push(record)
        return record
      },
    },
  }

  const credentialsStore = {
    registerCredential({ userId, credential }) {
      state.credentialsByUserId.set(userId, credential)
    },
  }

  const sessionGateway = {
    setVisitorMode: vi.fn(),
  }

  return {
    state,
    resources,
    credentialsStore,
    sessionGateway,
  }
}

function renderRegistrationFlow(dependencies) {
  const user = userEvent.setup()

  render(
    <MemoryRouter initialEntries={['/register']}>
      <Routes>
        <Route
          path="/register"
          element={
            <RegisterPage
              resources={dependencies.resources}
              credentialsStore={dependencies.credentialsStore}
              sessionGateway={dependencies.sessionGateway}
            />
          }
        />
        <Route path="/login" element={<LoginPage />} />
      </Routes>
    </MemoryRouter>,
  )

  return user
}

async function fillValidRegistrationForm(user) {
  await user.type(
    screen.getByLabelText(/nome de exibição/i),
    'Nova Pessoa',
  )
  await user.type(screen.getByLabelText(/identificador/i), 'novo.user')
  await user.type(screen.getByLabelText(/^e-mail$/i), 'novo.user@example.com')
  await user.type(
    screen.getByLabelText(/url do avatar/i),
    'https://example.com/avatar.png',
  )
  await user.type(screen.getByLabelText(/^bio/i), 'Bio inicial')
  await user.type(screen.getByLabelText(/^credencial$/i), 'credencial123')
  await user.type(
    screen.getByLabelText(/confirmar credencial/i),
    'credencial123',
  )
}

describe('US1 — integração do cadastro público', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('completa o cadastro em /register, cria conta ativa e encaminha para /login sem autenticar', async () => {
    const deps = createInMemoryDependencies()
    const user = renderRegistrationFlow(deps)

    await fillValidRegistrationForm(user)
    await user.click(screen.getByRole('button', { name: /criar conta/i }))

    expect(
      await screen.findByRole('heading', { name: /entrar na conta/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/conta criada com sucesso\. faça login para continuar/i),
    ).toBeInTheDocument()
    expect(screen.getByText(/\(novo\.user\)/i)).toBeInTheDocument()
    expect(deps.state.users).toHaveLength(1)
    expect(deps.state.users[0]).toMatchObject({
      username: 'novo.user',
      email: 'novo.user@example.com',
      status: 'active',
      role: 'user',
    })
    expect(deps.sessionGateway.setVisitorMode).toHaveBeenCalledTimes(1)
    expect(deps.state.credentialsByUserId.get('u_1')).toBe('credencial123')
  })

  it('mantém em /register e exibe feedback de duplicidade', async () => {
    const deps = createInMemoryDependencies([
      {
        id: 'u_seed_1',
        username: 'jaexiste',
        displayName: 'Já Existe',
        email: 'ja.existe@example.com',
        status: 'active',
        role: 'user',
        createdAt: '2026-11-20T12:00:00.000Z',
        updatedAt: '2026-11-20T12:00:00.000Z',
      },
    ])
    const user = renderRegistrationFlow(deps)

    await fillValidRegistrationForm(user)
    await user.clear(screen.getByLabelText(/^e-mail$/i))
    await user.type(screen.getByLabelText(/^e-mail$/i), 'JA.EXISTE@example.com')
    await user.click(screen.getByRole('button', { name: /criar conta/i }))

    expect(
      await screen.findAllByText(/este e-mail já está em uso/i),
    ).toHaveLength(2)
    expect(
      screen.getByRole('heading', { name: /criar sua conta/i }),
    ).toBeInTheDocument()
    expect(deps.state.users).toHaveLength(1)
  })

  it('bloqueia dados inválidos e não cria usuário parcialmente', async () => {
    const deps = createInMemoryDependencies()
    const user = renderRegistrationFlow(deps)

    await user.click(screen.getByRole('button', { name: /criar conta/i }))

    expect(
      await screen.findByText(/revise os campos obrigatórios/i),
    ).toBeInTheDocument()
    expect(deps.state.users).toHaveLength(0)
    expect(
      screen.getByLabelText(/^credencial$/i),
    ).toHaveAttribute('aria-invalid', 'true')
  })

  it('exibe orientação de que não existe criação administrativa de contas', () => {
    const deps = createInMemoryDependencies()
    renderRegistrationFlow(deps)

    expect(
      screen.getByText(/cadastro público é o único fluxo de criação de conta/i),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /criar conta administrativa/i }),
    ).not.toBeInTheDocument()
  })
})

