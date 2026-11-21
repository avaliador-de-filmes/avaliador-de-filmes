import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ProfilePage from '../../src/pages/profile-page/ui/profile-page'

function createUserSessionGateway() {
  return {
    getSession: vi.fn(async () => ({
      isAuthenticated: true,
      mode: 'authenticated',
      userId: 'u_1',
      user: {
        id: 'u_1',
        role: 'user',
        displayName: 'Cinéfilo',
      },
    })),
  }
}

function createProfileResources() {
  return {
    users: {
      getByIdForActor: vi.fn(async () => ({
        id: 'u_1',
        username: 'cinefilo',
        displayName: 'Cinéfilo',
        email: 'cinefilo@example.com',
        avatarUrl: null,
        bio: 'Apaixonado por cinema.',
      })),
    },
  }
}

describe('US3 — consulta do próprio perfil', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('aplica proteção de rota: visitante em /profile é encaminhado para /login', async () => {
    const visitorSessionGateway = {
      getSession: vi.fn(async () => ({
        isAuthenticated: false,
        mode: 'visitor',
        user: null,
        userId: null,
      })),
    }

    render(
      <MemoryRouter initialEntries={['/profile']}>
        <Routes>
          <Route
            path="/profile"
            element={
              <ProfilePage
                resources={createProfileResources()}
                sessionGateway={visitorSessionGateway}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      await screen.findByText(/você precisa entrar para acessar o perfil/i),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /ir para login/i })).toBeInTheDocument()
  })

  it('mostra projeção do usuário autenticado e nega listagem administrativa para role user', async () => {
    const resources = createProfileResources()
    const sessionGateway = createUserSessionGateway()

    render(
      <MemoryRouter initialEntries={['/profile']}>
        <Routes>
          <Route
            path="/profile"
            element={
              <ProfilePage
                resources={resources}
                sessionGateway={sessionGateway}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: /seu perfil/i })).toBeInTheDocument()
    expect(await screen.findByText(/@cinefilo/i)).toBeInTheDocument()
    expect(screen.getByText(/cinefilo@example.com/i)).toBeInTheDocument()
    expect(screen.getByText(/apaixonado por cinema\./i)).toBeInTheDocument()
    expect(
      screen.getByText(/listagem administrativa de usuários fica disponível apenas para operadores autorizados/i),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /\/admin\/users/i }),
    ).not.toBeInTheDocument()
  })
})

