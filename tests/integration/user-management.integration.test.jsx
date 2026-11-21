import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { JsonServerClientError } from '../../src/shared/api/json-server/client'
import UserManagementPage from '../../src/pages/user-management-page/ui/user-management-page'

const USERS = [
  {
    id: 'u_1',
    username: 'cinefilo',
    displayName: 'Cinéfilo',
    email: 'cinefilo@example.com',
    status: 'active',
    role: 'user',
    createdAt: '2026-11-21T12:00:00.000Z',
    updatedAt: '2026-11-21T12:00:00.000Z',
  },
  {
    id: 'u_2',
    username: 'desativado',
    displayName: 'Usuário Desativado',
    email: 'desativado@example.com',
    status: 'disabled',
    role: 'user',
    createdAt: '2026-11-20T12:00:00.000Z',
    updatedAt: '2026-11-20T12:00:00.000Z',
  },
]

function createOperatorSessionGateway() {
  return {
    getSession: vi.fn(async () => ({
      isAuthenticated: true,
      mode: 'authenticated',
      userId: 'u_op_1',
      user: {
        id: 'u_op_1',
        role: 'operator',
        displayName: 'Operador',
      },
    })),
  }
}

function createVisitorSessionGateway() {
  return {
    getSession: vi.fn(async () => ({
      isAuthenticated: false,
      mode: 'visitor',
      userId: null,
      user: null,
    })),
  }
}

function createResources() {
  return {
    users: {
      searchForActor: vi.fn(async ({ term }) => {
        const normalized = typeof term === 'string' ? term.trim().toLowerCase() : ''

        if (!normalized) {
          return USERS
        }

        return USERS.filter((user) =>
          [user.displayName, user.username, user.email]
            .join(' ')
            .toLowerCase()
            .includes(normalized),
        )
      }),
      getByIdForActor: vi.fn(async ({ id }) => USERS.find((user) => user.id === id) ?? null),
    },
  }
}

function renderPage({ initialEntry = '/admin/users', resources, sessionGateway }) {
  const user = userEvent.setup()

  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route
          path="/admin/users"
          element={
            <UserManagementPage
              resources={resources}
              sessionGateway={sessionGateway}
            />
          }
        />
        <Route
          path="/admin/users/:userId"
          element={
            <UserManagementPage
              resources={resources}
              sessionGateway={sessionGateway}
            />
          }
        />
        <Route path="/login" element={<h1>Entrar na conta</h1>} />
      </Routes>
    </MemoryRouter>,
  )

  return user
}

describe('US3 — integração da consulta administrativa de usuários', () => {
  it('lista usuários, permite busca e mostra estado vazio', async () => {
    const resources = createResources()
    const sessionGateway = createOperatorSessionGateway()
    const user = renderPage({ resources, sessionGateway })

    expect(
      await screen.findByRole('heading', { name: /painel administrativo/i }),
    ).toBeInTheDocument()
    expect(await screen.findByText(/cinéfilo/i)).toBeInTheDocument()
    expect(screen.getByText(/usuário desativado/i)).toBeInTheDocument()
    expect(screen.getAllByText(/desativado/i).length).toBeGreaterThan(0)

    await user.type(screen.getByLabelText(/nome, identificador ou e-mail/i), 'desativado')
    await user.click(screen.getByRole('button', { name: /buscar/i }))

    expect(await screen.findAllByText(/usuário desativado/i)).not.toHaveLength(0)
    expect(screen.queryByText(/^cinéfilo$/i)).not.toBeInTheDocument()

    await user.clear(screen.getByLabelText(/nome, identificador ou e-mail/i))
    await user.type(screen.getByLabelText(/nome, identificador ou e-mail/i), 'nao-encontrado')
    await user.click(screen.getByRole('button', { name: /buscar/i }))

    expect(
      await screen.findByRole('heading', { name: /nenhum usuário encontrado/i }),
    ).toBeInTheDocument()
  })

  it('bloqueia acesso de visitante com mensagem segura', async () => {
    const resources = createResources()
    const sessionGateway = createVisitorSessionGateway()
    renderPage({ resources, sessionGateway })

    expect(
      await screen.findByText(/acesso administrativo disponível apenas para operadores autenticados/i),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /ir para login/i })).toBeInTheDocument()
  })

  it('exibe erro genérico para falha de autorização da consulta', async () => {
    const resources = {
      users: {
        searchForActor: vi.fn(async () => {
          throw new JsonServerClientError({
            code: 'UNAUTHORIZED',
            message: 'forbidden',
            status: 403,
            retryable: false,
          })
        }),
        getByIdForActor: vi.fn(),
      },
    }
    const sessionGateway = createOperatorSessionGateway()
    renderPage({ resources, sessionGateway })

    expect(
      await screen.findByText(/você não possui permissão para consultar a lista administrativa/i),
    ).toBeInTheDocument()
  })
})

