import { describe, expect, it, vi } from 'vitest'
import { JsonServerClientError } from '../../src/shared/api/json-server/client'
import {
  AUTH_SESSION_ERROR_CODE,
  AUTH_SESSION_MODE,
  createAuthSessionGateway,
} from '../../src/shared/lib/auth-session'

const AUTH_MODE_KEY = 'avaliador.auth-session.mode'
const AUTH_USER_ID_KEY = 'avaliador.auth-session.user-id'

const ACTIVE_USER = {
  id: 'u_1',
  username: 'cinefilo',
  displayName: 'Usuário Teste',
  email: 'cinefilo@example.com',
  avatarUrl: null,
  bio: 'Apaixonado por cinema.',
  status: 'active',
  role: 'user',
  createdAt: '2026-11-21T12:00:00.000Z',
  updatedAt: '2026-11-21T12:00:00.000Z',
}

const DISABLED_USER = {
  ...ACTIVE_USER,
  status: 'disabled',
}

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
      testUserId: ACTIVE_USER.id,
      ...overrides,
    }),
  }
}

describe('createAuthSessionGateway foundational behavior', () => {
  it('loads authenticated session using stored userId when mode is authenticated', async () => {
    const { client, gateway } = createGateway()
    gateway.setAuthenticatedSession(ACTIVE_USER.id)
    client.get.mockResolvedValueOnce(ACTIVE_USER)

    const session = await gateway.getSession()

    expect(client.get).toHaveBeenCalledWith(`/users/${ACTIVE_USER.id}`)
    expect(session).toEqual({
      isAuthenticated: true,
      mode: AUTH_SESSION_MODE.authenticated,
      user: ACTIVE_USER,
      userId: ACTIVE_USER.id,
    })
    expect(gateway.getStoredUserId()).toBe(ACTIVE_USER.id)
  })

  it('returns visitor session without API call when mode is visitor', async () => {
    const storage = createStorage({ [AUTH_MODE_KEY]: AUTH_SESSION_MODE.visitor })
    const { client, gateway } = createGateway({ storage })

    await expect(gateway.getSession()).resolves.toEqual({
      isAuthenticated: false,
      mode: AUTH_SESSION_MODE.visitor,
      user: null,
      userId: null,
    })
    expect(client.get).not.toHaveBeenCalled()
  })

  it('moves to visitor mode when authenticated user is missing', async () => {
    const { client, gateway, storage } = createGateway()
    gateway.setAuthenticatedSession(ACTIVE_USER.id)
    client.get.mockRejectedValueOnce(
      new JsonServerClientError({
        code: 'NOT_FOUND',
        message: 'Not found',
        status: 404,
      }),
    )

    const session = await gateway.getSession()

    expect(session.mode).toBe(AUTH_SESSION_MODE.visitor)
    expect(storage.snapshot()[AUTH_MODE_KEY]).toBe(AUTH_SESSION_MODE.visitor)
    expect(storage.snapshot()[AUTH_USER_ID_KEY]).toBeUndefined()
  })

  it('moves to visitor mode when account is disabled', async () => {
    const { client, gateway, storage } = createGateway()
    gateway.setAuthenticatedSession(DISABLED_USER.id)
    client.get.mockResolvedValueOnce(DISABLED_USER)

    const session = await gateway.getSession()

    expect(session).toEqual({
      isAuthenticated: false,
      mode: AUTH_SESSION_MODE.visitor,
      user: null,
      userId: null,
    })
    expect(storage.snapshot()[AUTH_MODE_KEY]).toBe(AUTH_SESSION_MODE.visitor)
    expect(storage.snapshot()[AUTH_USER_ID_KEY]).toBeUndefined()
  })

  it('throws SESSION_FETCH_FAILED for retryable network/server failures', async () => {
    const { client, gateway } = createGateway()
    gateway.setAuthenticatedSession(ACTIVE_USER.id)
    client.get.mockRejectedValueOnce(
      new JsonServerClientError({
        code: 'NETWORK_ERROR',
        message: 'offline',
        retryable: true,
      }),
    )

    await expect(gateway.getSession()).rejects.toMatchObject({
      code: AUTH_SESSION_ERROR_CODE.SESSION_FETCH_FAILED,
      reason: 'NETWORK_ERROR',
    })
  })

  it('enforces authenticated access for protected operations', async () => {
    const storage = createStorage({ [AUTH_MODE_KEY]: AUTH_SESSION_MODE.visitor })
    const { gateway } = createGateway({ storage })

    await expect(gateway.requireAuthenticatedSession()).rejects.toMatchObject({
      code: AUTH_SESSION_ERROR_CODE.UNAUTHORIZED,
    })
  })

  it('supports explicit expire and clear transitions', () => {
    const { gateway, storage } = createGateway()
    gateway.setAuthenticatedSession(ACTIVE_USER.id)

    gateway.expireSession()
    expect(storage.snapshot()[AUTH_MODE_KEY]).toBe(AUTH_SESSION_MODE.visitor)
    expect(storage.snapshot()[AUTH_USER_ID_KEY]).toBeUndefined()

    gateway.setAuthenticatedSession(ACTIVE_USER.id)
    gateway.clearSessionMode()
    expect(storage.snapshot()[AUTH_MODE_KEY]).toBeUndefined()
    expect(storage.snapshot()[AUTH_USER_ID_KEY]).toBeUndefined()
  })

  it('preserves only non-sensitive retry form values when session expires', () => {
    const { gateway } = createGateway()
    gateway.setAuthenticatedSession(ACTIVE_USER.id)

    gateway.expireSession({
      retryFormFields: {
        identifier: 'cinefilo',
        rememberMe: true,
        credential: 'nao-persistir',
        token: 'nao-persistir',
        role: 'operator',
        status: 'active',
        otherAccountUserId: 'u_2',
      },
    })

    expect(gateway.readRetryFormFields()).toEqual({
      identifier: 'cinefilo',
      rememberMe: true,
    })
  })

  it('clears retry form data after session recovery and consume', () => {
    const { gateway } = createGateway()

    gateway.persistRetryFormFields({
      identifier: 'cinefilo@example.com',
      credential: 'nao-persistir',
    })
    expect(gateway.readRetryFormFields()).toEqual({
      identifier: 'cinefilo@example.com',
    })

    gateway.setAuthenticatedSession(ACTIVE_USER.id)
    expect(gateway.readRetryFormFields()).toEqual({})

    gateway.persistRetryFormFields({
      identifier: 'novo',
    })
    expect(gateway.consumeRetryFormFields()).toEqual({
      identifier: 'novo',
    })
    expect(gateway.readRetryFormFields()).toEqual({})
  })
})
