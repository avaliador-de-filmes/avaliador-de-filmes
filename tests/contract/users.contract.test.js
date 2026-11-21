import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '../mocks/server'
import {
  createJsonServerClient,
  JsonServerClientError,
} from '../../src/shared/api/json-server/client'
import { createJsonServerResources } from '../../src/shared/api/json-server/resources'

const BASE_URL = 'http://localhost:3001'

function createDb() {
  return {
    lastCreatePayload: null,
    users: [
      {
        id: 'u_1',
        username: 'cinefilo',
        displayName: 'Cinéfilo',
        email: 'cinefilo@example.com',
        avatarUrl: null,
        bio: 'Apaixonado por cinema.',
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
        avatarUrl: null,
        bio: null,
        status: 'disabled',
        role: 'user',
        createdAt: '2026-11-20T12:00:00.000Z',
        updatedAt: '2026-11-20T12:00:00.000Z',
      },
    ],
    concurrentConflictField: null,
  }
}

function normalizeIdentity(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

function createHandlers(db) {
  return [
    http.get(`${BASE_URL}/users`, ({ request }) => {
      const url = new URL(request.url)
      const q = normalizeIdentity(url.searchParams.get('q') ?? '')

      if (!q) {
        return HttpResponse.json(db.users)
      }

      const filtered = db.users.filter((user) =>
        [user.displayName, user.username, user.email]
          .filter((value) => typeof value === 'string')
          .some((value) => value.toLowerCase().includes(q)),
      )

      return HttpResponse.json(filtered)
    }),

    http.get(`${BASE_URL}/users/:id`, ({ params }) => {
      const user = db.users.find((entry) => entry.id === params.id)

      if (!user) {
        return HttpResponse.json(
          {
            message: 'Usuário não encontrado.',
          },
          { status: 404 },
        )
      }

      return HttpResponse.json(user)
    }),

    http.post(`${BASE_URL}/users`, async ({ request }) => {
      const payload = await request.json()
      db.lastCreatePayload = payload

      if (
        typeof payload?.username !== 'string' ||
        payload.username.length < 3 ||
        payload.username.length > 30
      ) {
        return HttpResponse.json(
          {
            message: 'Username inválido.',
            details: { field: 'username' },
          },
          { status: 422 },
        )
      }

      if (
        typeof payload?.displayName !== 'string' ||
        payload.displayName.trim().length < 1 ||
        payload.displayName.trim().length > 60
      ) {
        return HttpResponse.json(
          {
            message: 'Nome inválido.',
            details: { field: 'displayName' },
          },
          { status: 422 },
        )
      }

      if (
        typeof payload?.email !== 'string' ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)
      ) {
        return HttpResponse.json(
          {
            message: 'E-mail inválido.',
            details: { field: 'email' },
          },
          { status: 422 },
        )
      }

      const duplicateUsername = db.users.some(
        (user) => normalizeIdentity(user.username) === normalizeIdentity(payload.username),
      )
      if (duplicateUsername) {
        return HttpResponse.json(
          {
            message: 'Este identificador já está em uso.',
            details: { field: 'username' },
          },
          { status: 409 },
        )
      }

      const duplicateEmail = db.users.some(
        (user) => normalizeIdentity(user.email) === normalizeIdentity(payload.email),
      )
      if (duplicateEmail) {
        return HttpResponse.json(
          {
            message: 'Este e-mail já está em uso.',
            details: { field: 'email' },
          },
          { status: 409 },
        )
      }

      if (db.concurrentConflictField) {
        const field = db.concurrentConflictField
        db.concurrentConflictField = null
        return HttpResponse.json(
          {
            message:
              field === 'email'
                ? 'Este e-mail já está em uso.'
                : 'Este identificador já está em uso.',
            details: { field },
          },
          { status: 409 },
        )
      }

      const created = {
        id: payload.id ?? `u_${db.users.length + 1}`,
        ...payload,
      }
      db.users.push(created)
      return HttpResponse.json(created, { status: 201 })
    }),
  ]
}

describe('US1 — contrato do recurso users (POST /users)', () => {
  let db
  let resources

  beforeEach(() => {
    db = createDb()
    server.use(...createHandlers(db))

    const client = createJsonServerClient({ baseUrl: BASE_URL })
    resources = createJsonServerResources(client)
  })

  it('cria usuário com defaults active/user e sem credencial no payload', async () => {
    const created = await resources.users.create({
      username: '  NovoCinefilo ',
      displayName: '  Novo Cinéfilo ',
      email: '  NOVO@EXAMPLE.COM ',
      avatarUrl: null,
      bio: '  Conta criada via cadastro público. ',
    })

    expect(created).toMatchObject({
      id: expect.any(String),
      username: 'novocinefilo',
      displayName: 'Novo Cinéfilo',
      email: 'novo@example.com',
      status: 'active',
      role: 'user',
    })
    expect(Number.isNaN(Date.parse(created.createdAt))).toBe(false)
    expect(Number.isNaN(Date.parse(created.updatedAt))).toBe(false)
    expect(db.lastCreatePayload).toMatchObject({
      username: 'novocinefilo',
      displayName: 'Novo Cinéfilo',
      email: 'novo@example.com',
      status: 'active',
      role: 'user',
    })
    expect(db.lastCreatePayload).not.toHaveProperty('credential')
    expect(db.lastCreatePayload).not.toHaveProperty('credentialDigest')
  })

  it('rejeita payload com credencial no recurso users', async () => {
    const initialCount = db.users.length

    await expect(
      resources.users.create({
        username: 'novouser',
        displayName: 'Novo User',
        email: 'novo.user@example.com',
        credential: 'segredo-seguro',
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 422,
      details: { field: 'credential' },
      retryable: false,
    })

    expect(db.users).toHaveLength(initialCount)
  })

  it('rejeita validação de campos e preserva atomicidade', async () => {
    const initialCount = db.users.length

    await expect(
      resources.users.create({
        username: 'a',
        displayName: '',
        email: 'invalido',
        avatarUrl: 'nao-e-url',
        bio: 'a'.repeat(281),
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 422,
      retryable: false,
      details: {
        errors: expect.arrayContaining([
          expect.objectContaining({ field: 'username' }),
          expect.objectContaining({ field: 'displayName' }),
          expect.objectContaining({ field: 'email' }),
          expect.objectContaining({ field: 'avatarUrl' }),
          expect.objectContaining({ field: 'bio' }),
        ]),
      },
    })

    expect(db.users).toHaveLength(initialCount)
  })

  it('bloqueia duplicidade em contas active e disabled por username e e-mail', async () => {
    const initialCount = db.users.length

    await expect(
      resources.users.create({
        username: ' CINEFILO ',
        displayName: 'Clone',
        email: 'clone@example.com',
      }),
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      status: 409,
      details: { field: 'username' },
    })

    await expect(
      resources.users.create({
        username: 'novo-clone',
        displayName: 'Clone',
        email: ' DESATIVADO@example.com ',
      }),
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      status: 409,
      details: { field: 'email' },
    })

    expect(db.users).toHaveLength(initialCount)
  })

  it('mapeia conflito concorrente em POST sem criar duplicidade parcial', async () => {
    const initialCount = db.users.length
    db.concurrentConflictField = 'email'

    await expect(
      resources.users.create({
        username: 'usuario-concorrente',
        displayName: 'Usuário Concorrente',
        email: 'concorrente@example.com',
      }),
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      status: 409,
      details: { field: 'email' },
      retryable: false,
    })

    expect(db.users).toHaveLength(initialCount)
  })

  it('retorna NETWORK_ERROR recuperável em falha de comunicação', async () => {
    const initialCount = db.users.length
    server.use(http.post(`${BASE_URL}/users`, () => HttpResponse.error()))

    await expect(
      resources.users.create({
        username: 'falha-rede',
        displayName: 'Falha Rede',
        email: 'falha.rede@example.com',
      }),
    ).rejects.toBeInstanceOf(JsonServerClientError)

    await expect(
      resources.users.create({
        username: 'falha-rede',
        displayName: 'Falha Rede',
        email: 'falha.rede@example.com',
      }),
    ).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      retryable: true,
    })

    expect(db.users).toHaveLength(initialCount)
  })
})

describe('US3 — contrato de consulta de usuários (GET /users, GET /users/{id})', () => {
  let db
  let resources
  const operatorActor = {
    isAuthenticated: true,
    userId: 'u_op_1',
    role: 'operator',
    user: { id: 'u_op_1', role: 'operator' },
  }
  const userActor = {
    isAuthenticated: true,
    userId: 'u_1',
    role: 'user',
    user: { id: 'u_1', role: 'user' },
  }
  const visitorActor = {
    isAuthenticated: false,
  }

  beforeEach(() => {
    db = createDb()
    db.users.push({
      id: 'u_op_1',
      username: 'operador',
      displayName: 'Operador',
      email: 'operador@example.com',
      avatarUrl: null,
      bio: 'Gestão',
      status: 'active',
      role: 'operator',
      createdAt: '2026-11-21T12:00:00.000Z',
      updatedAt: '2026-11-21T12:00:00.000Z',
    })
    server.use(...createHandlers(db))

    const client = createJsonServerClient({ baseUrl: BASE_URL })
    resources = createJsonServerResources(client)
  })

  it('retorna projeção administrativa para operador e permite busca parcial sem case sensitive', async () => {
    const list = await resources.users.listForActor({ actor: operatorActor })
    expect(list).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'u_1',
          username: 'cinefilo',
          displayName: 'Cinéfilo',
          email: 'cinefilo@example.com',
          status: 'active',
          role: 'user',
          createdAt: expect.any(String),
          updatedAt: expect.any(String),
        }),
      ]),
    )
    expect(list[0]).not.toHaveProperty('credential')
    expect(list[0]).not.toHaveProperty('credentialDigest')

    const filtered = await resources.users.searchForActor({
      actor: operatorActor,
      term: '  CINE  ',
    })
    expect(filtered).toEqual([
      expect.objectContaining({
        id: 'u_1',
      }),
    ])

    const empty = await resources.users.searchForActor({
      actor: operatorActor,
      term: 'sem-correspondencia',
    })
    expect(empty).toEqual([])
  })

  it('retorna projeção própria para usuário e bloqueia consulta de outro id', async () => {
    const ownProfile = await resources.users.getByIdForActor({
      actor: userActor,
      id: 'u_1',
    })
    expect(ownProfile).toEqual({
      id: 'u_1',
      username: 'cinefilo',
      displayName: 'Cinéfilo',
      email: 'cinefilo@example.com',
      avatarUrl: null,
      bio: 'Apaixonado por cinema.',
    })
    expect(ownProfile).not.toHaveProperty('status')
    expect(ownProfile).not.toHaveProperty('role')
    expect(ownProfile).not.toHaveProperty('updatedAt')

    await expect(
      resources.users.getByIdForActor({
        actor: userActor,
        id: 'u_2',
      }),
    ).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      status: 403,
      message: 'Você não possui permissão para consultar este usuário.',
    })
  })

  it('retorna erro genérico de autorização para visitante sem revelar contas', async () => {
    await expect(
      resources.users.listForActor({ actor: visitorActor }),
    ).rejects.toBeInstanceOf(JsonServerClientError)

    await expect(
      resources.users.listForActor({ actor: visitorActor }),
    ).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      status: 403,
      message: 'Você não possui permissão para consultar usuários.',
    })
  })

  it('permite ao operador consultar detalhes de conta desativada', async () => {
    const disabled = await resources.users.getByIdForActor({
      actor: operatorActor,
      id: 'u_2',
    })

    expect(disabled).toMatchObject({
      id: 'u_2',
      displayName: 'Usuário Desativado',
      status: 'disabled',
      role: 'user',
    })
  })
})

describe('US4/US5 — contrato de mutações protegidas', () => {
  const existing = {
    id: 'u_1',
    username: 'cinefilo',
    displayName: 'Cinéfilo',
    email: 'cinefilo@example.com',
    avatarUrl: null,
    bio: null,
    status: 'active',
    role: 'user',
    createdAt: '2026-11-21T12:00:00.000Z',
    updatedAt: '2026-11-21T12:00:00.000Z',
  }

  function createMutationResources() {
    const patch = vi.fn(async (_path, payload) => ({ ...existing, ...payload, updatedAt: '2026-11-21T12:01:00.000Z' }))
    const client = {
      get: vi.fn(async (path) => path === '/users/u_1' ? existing : [existing]),
      patch,
    }
    return { resources: createJsonServerResources(client), patch }
  }

  it('rejeita versão desatualizada sem PATCH', async () => {
    const { resources, patch } = createMutationResources()
    await expect(resources.users.update('u_1', { displayName: 'Novo' }, {
      expectedUpdatedAt: 'old',
    })).rejects.toMatchObject({ code: 'CONFLICT', details: { field: 'updatedAt' } })
    expect(patch).not.toHaveBeenCalled()
  })

  it('desativa com status disabled e preserva relações fora do users gateway', async () => {
    const { resources, patch } = createMutationResources()
    const result = await resources.users.deactivate('u_1', {
      expectedUpdatedAt: existing.updatedAt,
    })
    expect(result).toMatchObject({ status: 'disabled' })
    expect(patch).toHaveBeenCalledWith('/users/u_1', expect.objectContaining({ status: 'disabled', updatedAt: expect.any(String) }))
  })
})

