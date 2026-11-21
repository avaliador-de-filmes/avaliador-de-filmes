import { USER_ROLE } from '../../entities/user/model/user-role'
import { USER_STATUS } from '../../entities/user/model/user-status'

const DEFAULT_STORAGE_KEY = 'avaliador.simulated-credentials'

export const SIMULATED_CREDENTIAL_CONSTRAINTS = Object.freeze({
  minLength: 8,
  maxLength: 128,
})

export class SimulatedCredentialError extends Error {
  constructor({ code, message }) {
    super(message)
    this.name = 'SimulatedCredentialError'
    this.code = code
  }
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

function normalizeUserId(userId) {
  if (typeof userId !== 'string' || !userId.trim()) {
    throw new SimulatedCredentialError({
      code: 'VALIDATION_ERROR',
      message: 'userId é obrigatório para operar credenciais simuladas.',
    })
  }

  return userId.trim()
}

function normalizeCredentialValue(value, fieldName) {
  if (typeof value !== 'string') {
    throw new SimulatedCredentialError({
      code: 'VALIDATION_ERROR',
      message: `${fieldName} deve ser uma string.`,
    })
  }

  if (
    value.length < SIMULATED_CREDENTIAL_CONSTRAINTS.minLength ||
    value.length > SIMULATED_CREDENTIAL_CONSTRAINTS.maxLength
  ) {
    throw new SimulatedCredentialError({
      code: 'VALIDATION_ERROR',
      message: `${fieldName} deve ter entre ${SIMULATED_CREDENTIAL_CONSTRAINTS.minLength} e ${SIMULATED_CREDENTIAL_CONSTRAINTS.maxLength} caracteres.`,
    })
  }

  return value
}

function assertMatchingConfirmation(credential, confirmation) {
  if (credential !== confirmation) {
    throw new SimulatedCredentialError({
      code: 'VALIDATION_ERROR',
      message: 'Confirmação de credencial diferente do valor informado.',
    })
  }
}

function encodeBase64(value) {
  if (typeof btoa === 'function') {
    return btoa(value)
  }

  if (typeof Buffer !== 'undefined') {
    return Buffer.from(value, 'utf8').toString('base64')
  }

  throw new SimulatedCredentialError({
    code: 'SERVER_ERROR',
    message: 'Ambiente sem suporte para digest de credencial simulada.',
  })
}

function digestCredential(credential) {
  return `sim:${encodeBase64(credential)}`
}

function parseStoragePayload(raw) {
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

export function createSimulatedCredentialsStore(options = {}) {
  const storage = resolveStorage(options.storage)
  const storageKey = options.storageKey ?? DEFAULT_STORAGE_KEY

  function readState() {
    return parseStoragePayload(storage.getItem(storageKey))
  }

  function writeState(state) {
    storage.setItem(storageKey, JSON.stringify(state))
  }

  function setCredential({ userId, credential, confirmation }) {
    const normalizedUserId = normalizeUserId(userId)
    const normalizedCredential = normalizeCredentialValue(
      credential,
      'credential',
    )
    const normalizedConfirmation = normalizeCredentialValue(
      confirmation,
      'confirmation',
    )

    assertMatchingConfirmation(normalizedCredential, normalizedConfirmation)

    const state = readState()
    state[normalizedUserId] = digestCredential(normalizedCredential)
    writeState(state)
  }

  function registerCredential({ userId, credential, confirmation }) {
    setCredential({ userId, credential, confirmation })
  }

  function resetCredential({
    actorRole,
    userStatus,
    userId,
    credential,
    confirmation,
  }) {
    if (actorRole !== USER_ROLE.operator) {
      throw new SimulatedCredentialError({
        code: 'UNAUTHORIZED',
        message: 'Somente operador pode substituir credencial simulada.',
      })
    }

    if (userStatus !== USER_STATUS.active) {
      throw new SimulatedCredentialError({
        code: 'ACCOUNT_DISABLED',
        message: 'Credencial de conta desativada não pode ser redefinida.',
      })
    }

    setCredential({ userId, credential, confirmation })
  }

  function verifyCredential({ userId, credential, userStatus = USER_STATUS.active }) {
    if (userStatus !== USER_STATUS.active) {
      return false
    }

    const normalizedUserId = normalizeUserId(userId)
    const normalizedCredential = normalizeCredentialValue(
      credential,
      'credential',
    )
    const state = readState()
    const storedDigest = state[normalizedUserId]

    if (!storedDigest) {
      return false
    }

    return storedDigest === digestCredential(normalizedCredential)
  }

  function invalidateCredential(userId) {
    const normalizedUserId = normalizeUserId(userId)
    const state = readState()
    delete state[normalizedUserId]
    writeState(state)
  }

  function hasCredential(userId) {
    const normalizedUserId = normalizeUserId(userId)
    const state = readState()
    return Boolean(state[normalizedUserId])
  }

  function clear() {
    storage.removeItem(storageKey)
  }

  return {
    registerCredential,
    resetCredential,
    verifyCredential,
    invalidateCredential,
    hasCredential,
    clear,
  }
}

export const simulatedCredentialsStore = createSimulatedCredentialsStore()

