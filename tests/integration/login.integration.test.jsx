import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import LoginPage from '../../src/pages/login-page/ui/login-page'

function normalizeIdentity(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

function createIntegrationDeps() {
  const state = {
    session: {
      mode: 'visitor',
      userId: null,
    },
    users: [
      {
        id: 'u_1',
        username: 'cinefilo',
        displayName: 'Cinéfilo',
        email: 'cinefilo@example.com',
        status: 'active',
        role: 'user',
      },
      {
        id: 'u_2',
        username: 'desativado',
        displayName: 'Conta Desativada',
        email: 'desativado@example.com',
        status: 'disabled',
        role: 'user',
      },
    ],
    credentials: new Map([
      ['u_1', 'credencial123'],
      ['u_2', 'credencial123'],
    ]),
  }

  const resources = {
    users: {
      async findByLoginIdentifier(identifier) {
        const normalized = normalizeIdentity(identifier)
        return (
          state.users.find((user) => user.username === normalized) ??
          state.users.find((user) => user.email === normalized) ??
          null
        )
      },
    },
  }

  const credentialsStore = {
    verifyCredential({ userId, credential, userStatus }) {
      if (userStatus !== 'active') {
        return false
      }

      return state.credentials.get(userId) === credential
    },
  }

  const sessionGateway = {
    async getSession() {
      if (state.session.mode !== 'authenticated' || !state.session.userId) {
        return {
          isAuthenticated: false,
          mode: 'visitor',
          user: null,
          userId: null,
        }
      }

      const user = state.users.find((entry) => entry.id === state.session.userId)

      if (!user || user.status !== 'active') {
        state.session = { mode: 'visitor', userId: null }
        return {
          isAuthenticated: false,
          mode: 'visitor',
          user: null,
          userId: null,
        }
      }

      return {
        isAuthenticated: true,
        mode: 'authenticated',
        user,
        userId: user.id,
      }
    },
    setAuthenticatedSession: vi.fn((userId) => {
      state.session = { mode: 'authenticated', userId }
    }),
    setVisitorMode: vi.fn(() => {
      state.session = { mode: 'visitor', userId: null }
    }),
  }

  return { state, resources, credentialsStore, sessionGateway }
}

function renderLogin(deps, initialEntries = ['/login']) {
  const user = userEvent.setup()

  render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route
          path="/login"
          element={
            <LoginPage
              resources={deps.resources}
              credentialsStore={deps.credentialsStore}
              sessionGateway={deps.sessionGateway}
            />
          }
        />
        <Route path="/register" element={<h1>Criar sua conta</h1>} />
        <Route path="/profile" element={<h1>Seu perfil</h1>} />
      </Routes>
    </MemoryRouter>,
  )

  return user
}

describe('US2 — integração do fluxo de login', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('aceita login por username e redireciona para /profile', async () => {
    const deps = createIntegrationDeps()
    const user = renderLogin(deps)

    await user.type(
      screen.getByLabelText(/identificador ou e-mail/i),
      '  CINEFILO ',
    )
    await user.type(screen.getByLabelText(/^credencial$/i), 'credencial123')
    await user.click(screen.getByRole('button', { name: /^entrar$/i }))

    expect(await screen.findByRole('heading', { name: /seu perfil/i })).toBeInTheDocument()
    expect(deps.sessionGateway.setAuthenticatedSession).toHaveBeenCalledWith('u_1')
  })

  it('aceita login por e-mail e permite envio por teclado', async () => {
    const deps = createIntegrationDeps()
    const user = renderLogin(deps)

    await user.type(
      screen.getByLabelText(/identificador ou e-mail/i),
      '  CINEFILO@EXAMPLE.COM ',
    )
    await user.type(screen.getByLabelText(/^credencial$/i), 'credencial123{Enter}')

    expect(await screen.findByRole('heading', { name: /seu perfil/i })).toBeInTheDocument()
  })

  it('exibe mensagem genérica para credenciais inválidas e conta desativada', async () => {
    const deps = createIntegrationDeps()
    const user = renderLogin(deps)

    await user.type(screen.getByLabelText(/identificador ou e-mail/i), 'cinefilo')
    await user.type(screen.getByLabelText(/^credencial$/i), 'errada123')
    await user.click(screen.getByRole('button', { name: /^entrar$/i }))

    expect(
      await screen.findAllByText(
        /credenciais inválidas\. verifique seus dados e tente novamente\./i,
      ),
    ).toHaveLength(2)
    expect(
      screen.queryByRole('heading', { name: /seu perfil/i }),
    ).not.toBeInTheDocument()

    await user.clear(screen.getByLabelText(/identificador ou e-mail/i))
    await user.type(
      screen.getByLabelText(/identificador ou e-mail/i),
      'desativado@example.com',
    )
    await user.type(screen.getByLabelText(/^credencial$/i), 'credencial123')
    await user.click(screen.getByRole('button', { name: /^entrar$/i }))

    expect(
      await screen.findAllByText(
        /credenciais inválidas\. verifique seus dados e tente novamente\./i,
      ),
    ).toHaveLength(2)
    expect(deps.sessionGateway.setAuthenticatedSession).not.toHaveBeenCalledWith('u_2')
  })

  it('mostra link para cadastro e mantém telas de login/cadastro separadas', async () => {
    const deps = createIntegrationDeps()
    const user = renderLogin(deps)

    expect(
      screen.getByRole('heading', { name: /entrar na conta/i }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: /criar sua conta/i }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: /criar conta/i }))
    expect(
      await screen.findByRole('heading', { name: /criar sua conta/i }),
    ).toBeInTheDocument()
  })
})

