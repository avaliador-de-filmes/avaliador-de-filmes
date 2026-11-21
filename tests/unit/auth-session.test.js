import { describe, expect, it, vi } from 'vitest'
import { JsonServerClientError } from '../../src/shared/api/json-server/client'
import {
  AUTH_SESSION_ERROR_CODE,
  AUTH_SESSION_MODE,
  createAuthSessionGateway,
} from '../../src/shared/lib/auth-session'

const USER = {
  id: 'u_1',
  username: 'cinefilo',
  displayName: 'Usuário Teste',
  avatarUrl: null,
  createdAt: '2026-11-18T12:00:00.000Z',
}

const STORAGE_KEY = 'avaliador.auth-session.mode'

function createStorage(initial = {}) {
  const store = new Map(Object.entries(initial))

  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    snapshot: () => Object.fromEntries(store),
  }
}

function createClient() {
  return {
    get: vi.fn(),
  }
}

function createGateway(overrides = {}) {
  const client = overrides.client ?? createClient()
  const storage = overrides.storage ?? createStorage()

  return {
    client,
    storage,
    gateway: createAuthSessionGateway({
      client,
      storage,
      testUserId: USER.id,
      ...overrides,
    }),
  }
}

function createClientError(code, overrides = {}) {
  return new JsonServerClientError({
    code,
    message: 'Falha simulada.',
    ...overrides,
  })
}

async function captureError(promise) {
  return promise.catch((error) => error)
}

describe('createAuthSessionGateway', () => {
  it('carrega o usuário da sessão autenticada padrão', async () => {
    const { client, gateway } = createGateway()
    client.get.mockResolvedValueOnce(USER)

    const session = await gateway.getSession()

    expect(session).toEqual({
      isAuthenticated: true,
      mode: AUTH_SESSION_MODE.authenticated,
      user: USER,
      userId: USER.id,
    })
    expect(client.get).toHaveBeenCalledWith(`/users/${USER.id}`)
  })

  it('usa o usuário de teste quando o id informado é vazio', async () => {
    const { client, gateway } = createGateway()
    client.get.mockResolvedValueOnce(USER)

    await gateway.fetchUserById('   ')

    expect(client.get).toHaveBeenCalledWith(`/users/${USER.id}`)
  })

  it('retorna sessão de visitante sem consultar a API', async () => {
    const storage = createStorage({ [STORAGE_KEY]: 'visitor' })
    const { client, gateway } = createGateway({ storage })

    await expect(gateway.getSession()).resolves.toEqual({
      isAuthenticated: false,
      mode: AUTH_SESSION_MODE.visitor,
      user: null,
      userId: null,
    })
    expect(client.get).not.toHaveBeenCalled()
  })

  it('persiste a alternância entre sessão autenticada e visitante', () => {
    const { storage, gateway } = createGateway()

    expect(gateway.setVisitorMode()).toBe(AUTH_SESSION_MODE.visitor)
    expect(storage.snapshot()[STORAGE_KEY]).toBe(AUTH_SESSION_MODE.visitor)

    expect(gateway.setAuthenticatedMode()).toBe(AUTH_SESSION_MODE.authenticated)
    expect(storage.snapshot()[STORAGE_KEY]).toBe(AUTH_SESSION_MODE.authenticated)

    expect(gateway.setMode('modo-invalido')).toBe(
      AUTH_SESSION_MODE.authenticated,
    )

    gateway.clearSessionMode()
    expect(storage.snapshot()[STORAGE_KEY]).toBeUndefined()
  })

  it('recupera o usuário pela listagem quando o endpoint direto retorna 404', async () => {
    const { client, gateway } = createGateway()
    client.get
      .mockRejectedValueOnce(createClientError('NOT_FOUND', { status: 404 }))
      .mockResolvedValueOnce([USER])

    const session = await gateway.getSession()

    expect(session.user).toEqual(USER)
    expect(client.get).toHaveBeenNthCalledWith(1, `/users/${USER.id}`)
    expect(client.get).toHaveBeenNthCalledWith(2, '/users', {
      query: { id: USER.id },
    })
  })

  it('informa usuário não encontrado com orientação de configuração', async () => {
    const { client, gateway } = createGateway()
    client.get
      .mockRejectedValueOnce(createClientError('NOT_FOUND', { status: 404 }))
      .mockResolvedValueOnce([])

    const error = await captureError(gateway.getSession())

    expect(error).toMatchObject({
      name: 'AuthSessionError',
      code: AUTH_SESSION_ERROR_CODE.USER_NOT_FOUND,
      reason: 'NOT_FOUND',
      status: 404,
    })
    expect(error.message).toContain('VITE_TEST_USER_ID')
    expect(error.message).toContain('mocks/db.json')
  })

  it('orienta a subir o ambiente quando a API está indisponível', async () => {
    const { client, gateway } = createGateway()
    client.get.mockRejectedValueOnce(createClientError('NETWORK_ERROR'))

    const error = await captureError(gateway.getSession())

    expect(error).toMatchObject({
      code: AUTH_SESSION_ERROR_CODE.SESSION_FETCH_FAILED,
      reason: 'NETWORK_ERROR',
    })
    expect(error.message).toContain('npm run dev:full')
    expect(error.cause).toBeInstanceOf(JsonServerClientError)
  })

  it('informa falha do JSON Server com mensagem acionável', async () => {
    const { client, gateway } = createGateway()
    client.get.mockRejectedValueOnce(
      createClientError('SERVER_ERROR', { status: 500 }),
    )

    const error = await captureError(gateway.getSession())

    expect(error).toMatchObject({
      code: AUTH_SESSION_ERROR_CODE.SESSION_FETCH_FAILED,
      reason: 'SERVER_ERROR',
      status: 500,
    })
    expect(error.message).toContain('JSON Server')
  })

  it('informa recusa de acesso da API local', async () => {
    const { client, gateway } = createGateway()
    client.get.mockRejectedValueOnce(
      createClientError('UNAUTHORIZED', { status: 401 }),
    )

    const error = await captureError(gateway.getSession())

    expect(error).toMatchObject({
      code: AUTH_SESSION_ERROR_CODE.SESSION_FETCH_FAILED,
      reason: 'UNAUTHORIZED',
      status: 401,
    })
    expect(error.message).toContain('recusou a requisição')
  })

  it('propaga falha da listagem de fallback como erro de sessão', async () => {
    const { client, gateway } = createGateway()
    client.get
      .mockRejectedValueOnce(createClientError('NOT_FOUND', { status: 404 }))
      .mockRejectedValueOnce(createClientError('SERVER_ERROR', { status: 500 }))

    const error = await captureError(gateway.getSession())

    expect(error).toMatchObject({
      code: AUTH_SESSION_ERROR_CODE.SESSION_FETCH_FAILED,
      reason: 'SERVER_ERROR',
      status: 500,
    })
    expect(error.cause.code).toBe('SERVER_ERROR')
  })

  it('converte erros inesperados em mensagem amigável', async () => {
    const { client, gateway } = createGateway()
    client.get.mockRejectedValueOnce(new Error('falha inesperada'))

    const error = await captureError(gateway.getSession())

    expect(error).toMatchObject({
      code: AUTH_SESSION_ERROR_CODE.SESSION_FETCH_FAILED,
      reason: 'UNKNOWN',
    })
    expect(error.message).toContain('Verifique se a API local está em execução')
  })

  it('bloqueia operações autenticadas no modo visitante', async () => {
    const storage = createStorage({ [STORAGE_KEY]: 'visitor' })
    const { gateway } = createGateway({ storage })

    await expect(gateway.requireAuthenticatedSession()).rejects.toMatchObject({
      code: AUTH_SESSION_ERROR_CODE.UNAUTHORIZED,
      message: 'Operação disponível apenas para usuários autenticados.',
    })
  })
})
