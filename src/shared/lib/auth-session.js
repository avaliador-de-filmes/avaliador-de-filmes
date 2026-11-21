import { JsonServerClientError, jsonServerClient } from '../api/json-server/client'
import { canAuthenticateUser } from '../../entities/user/model/user-status'

export const AUTH_SESSION_MODE = Object.freeze({
  authenticated: 'authenticated',
  visitor: 'visitor',
})

const DEFAULT_STORAGE_KEY = 'avaliador.auth-session.mode'
const DEFAULT_USER_ID_STORAGE_KEY = 'avaliador.auth-session.user-id'
const DEFAULT_RETRY_FORM_STORAGE_KEY = 'avaliador.auth-session.retry-form'
const DEFAULT_USER_ID = 'u_1'

export const AUTH_SESSION_ERROR_CODE = Object.freeze({
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  ACCOUNT_DISABLED: 'ACCOUNT_DISABLED',
  SESSION_FETCH_FAILED: 'SESSION_FETCH_FAILED',
  UNAUTHORIZED: 'UNAUTHORIZED',
})

const SENSITIVE_RETRY_FIELDS = [
  'credential',
  'password',
  'token',
  'role',
  'status',
  'userid',
]

const SESSION_ERROR_MESSAGES = Object.freeze({
  USER_NOT_FOUND:
    'Usuário da sessão não encontrado. Verifique o seed em mocks/db.json.',
  NETWORK_ERROR:
    'Não foi possível conectar à API local. Inicie o ambiente com "npm run dev" e tente novamente.',
  SERVER_ERROR:
    'A API local respondeu com erro. Verifique se o JSON Server está em execução e tente novamente.',
  UNAUTHORIZED:
    'A API local recusou a requisição da sessão. Verifique a configuração de acesso.',
  DEFAULT:
    'Não foi possível carregar o usuário da sessão. Verifique se a API local está em execução e tente novamente.',
})

function getEnv() {
  if (typeof import.meta === 'undefined') {
    return {}
  }

  return import.meta.env ?? {}
}

function getDefaultUserId() {
  const env = getEnv()
  return env.VITE_TEST_USER_ID ?? DEFAULT_USER_ID
}

function createMemoryStorage() {
  const store = new Map()

  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null
    },
    setItem(key, value) {
      store.set(key, String(value))
    },
    removeItem(key) {
      store.delete(key)
    },
  }
}

function resolveStorage(customStorage) {
  if (customStorage) {
    return customStorage
  }

  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage
  }

  return createMemoryStorage()
}

function normalizeMode(mode) {
  if (mode === AUTH_SESSION_MODE.visitor) {
    return AUTH_SESSION_MODE.visitor
  }

  if (mode === AUTH_SESSION_MODE.authenticated) {
    return AUTH_SESSION_MODE.authenticated
  }

  return AUTH_SESSION_MODE.visitor
}

function createVisitorSession() {
  return {
    isAuthenticated: false,
    mode: AUTH_SESSION_MODE.visitor,
    user: null,
    userId: null,
  }
}

function createAuthenticatedSession(user) {
  return {
    isAuthenticated: true,
    mode: AUTH_SESSION_MODE.authenticated,
    user,
    userId: user.id,
  }
}

export class AuthSessionError extends Error {
  constructor({ code, message, cause, reason, status }) {
    super(message)
    this.name = 'AuthSessionError'
    this.code = code
    this.reason = reason ?? null
    this.status = status ?? null
    this.cause = cause ?? null
  }
}

function resolveFetchFailure(error) {
  if (!(error instanceof JsonServerClientError)) {
    return {
      message: SESSION_ERROR_MESSAGES.DEFAULT,
      reason: 'UNKNOWN',
      status: null,
    }
  }

  const message =
    SESSION_ERROR_MESSAGES[error.code] ?? SESSION_ERROR_MESSAGES.DEFAULT

  return {
    message,
    reason: error.code,
    status: error.status ?? null,
  }
}

export function createAuthSessionGateway(options = {}) {
  const client = options.client ?? jsonServerClient
  const storage = resolveStorage(options.storage)
  const storageKey = options.storageKey ?? DEFAULT_STORAGE_KEY
  const userIdStorageKey =
    options.userIdStorageKey ?? DEFAULT_USER_ID_STORAGE_KEY
  const retryFormStorageKey =
    options.retryFormStorageKey ?? DEFAULT_RETRY_FORM_STORAGE_KEY
  const testUserId = options.testUserId ?? getDefaultUserId()

  function getMode() {
    const saved = storage.getItem(storageKey)
    const normalized = normalizeMode(saved)

    if (saved !== normalized) {
      storage.setItem(storageKey, normalized)
    }

    return normalized
  }

  function setMode(mode) {
    const normalized = normalizeMode(mode)
    storage.setItem(storageKey, normalized)
    return normalized
  }

  function getStoredUserId() {
    const stored = storage.getItem(userIdStorageKey)

    if (typeof stored !== 'string' || !stored.trim()) {
      return null
    }

    return stored.trim()
  }

  function setStoredUserId(userId) {
    if (typeof userId !== 'string' || !userId.trim()) {
      storage.removeItem(userIdStorageKey)
      return null
    }

    const normalized = userId.trim()
    storage.setItem(userIdStorageKey, normalized)
    return normalized
  }

  function setVisitorMode() {
    setStoredUserId(null)
    return setMode(AUTH_SESSION_MODE.visitor)
  }

  function setAuthenticatedMode(userId = testUserId) {
    setStoredUserId(userId)
    clearRetryFormFields()
    return setMode(AUTH_SESSION_MODE.authenticated)
  }

  function setAuthenticatedSession(userId) {
    return setAuthenticatedMode(userId)
  }

  function sanitizeRetryFormFields(fields = {}) {
    if (!fields || typeof fields !== 'object' || Array.isArray(fields)) {
      return {}
    }

    return Object.entries(fields).reduce((acc, [key, value]) => {
      const normalizedKey = String(key).trim()
      const lowerKey = normalizedKey.toLowerCase()
      const isSensitive = SENSITIVE_RETRY_FIELDS.some((token) =>
        lowerKey.includes(token),
      )

      if (isSensitive) {
        return acc
      }

      if (typeof value === 'string') {
        acc[normalizedKey] = value
        return acc
      }

      if (typeof value === 'number' || typeof value === 'boolean') {
        acc[normalizedKey] = value
      }

      return acc
    }, {})
  }

  function readRetryFormFields() {
    const raw = storage.getItem(retryFormStorageKey)

    if (!raw) {
      return {}
    }

    try {
      const parsed = JSON.parse(raw)
      return parsed && typeof parsed === 'object' ? parsed : {}
    } catch {
      return {}
    }
  }

  function persistRetryFormFields(fields = {}) {
    const sanitized = sanitizeRetryFormFields(fields)

    if (Object.keys(sanitized).length === 0) {
      storage.removeItem(retryFormStorageKey)
      return {}
    }

    storage.setItem(retryFormStorageKey, JSON.stringify(sanitized))
    return sanitized
  }

  function clearRetryFormFields() {
    storage.removeItem(retryFormStorageKey)
  }

  function consumeRetryFormFields() {
    const fields = readRetryFormFields()
    clearRetryFormFields()
    return fields
  }

  function expireSession(options = {}) {
    const retryFormFields = options?.retryFormFields

    if (retryFormFields) {
      persistRetryFormFields(retryFormFields)
    } else {
      clearRetryFormFields()
    }

    return setVisitorMode()
  }

  async function fetchUserById(userId = getStoredUserId() ?? testUserId) {
    const normalizedUserId =
      typeof userId === 'string' && userId.trim() ? userId.trim() : testUserId

    try {
      return await client.get(`/users/${normalizedUserId}`)
    } catch (error) {
      if (error instanceof JsonServerClientError && error.code === 'NOT_FOUND') {
        return null
      }

      const failure = resolveFetchFailure(error)

      throw new AuthSessionError({
        code: AUTH_SESSION_ERROR_CODE.SESSION_FETCH_FAILED,
        message: failure.message,
        reason: failure.reason,
        status: failure.status,
        cause: error,
      })
    }
  }

  async function getSession() {
    const mode = getMode()

    if (mode === AUTH_SESSION_MODE.visitor) {
      return createVisitorSession()
    }

    const sessionUserId = getStoredUserId() ?? testUserId
    const user = await fetchUserById(sessionUserId)

    if (!user) {
      setVisitorMode()
      return createVisitorSession()
    }

    if (!canAuthenticateUser(user)) {
      setVisitorMode()
      return createVisitorSession()
    }

    setStoredUserId(user.id)
    setMode(AUTH_SESSION_MODE.authenticated)
    return createAuthenticatedSession(user)
  }

  async function requireAuthenticatedSession() {
    const session = await getSession()

    if (!session.isAuthenticated) {
      throw new AuthSessionError({
        code: AUTH_SESSION_ERROR_CODE.UNAUTHORIZED,
        message: 'Operação disponível apenas para usuários autenticados.',
      })
    }

    return session
  }

  function clearSessionMode() {
    storage.removeItem(storageKey)
    storage.removeItem(userIdStorageKey)
    clearRetryFormFields()
  }

  return {
    getMode,
    getStoredUserId,
    setMode,
    setVisitorMode,
    setAuthenticatedMode,
    setAuthenticatedSession,
    expireSession,
    sanitizeRetryFormFields,
    readRetryFormFields,
    persistRetryFormFields,
    consumeRetryFormFields,
    clearRetryFormFields,
    clearSessionMode,
    getSession,
    requireAuthenticatedSession,
    fetchUserById,
  }
}

export const authSessionGateway = createAuthSessionGateway()
