import { JsonServerClientError, jsonServerClient } from './client'
import {
  SIMULATED_CREDENTIAL_CONSTRAINTS,
  SimulatedCredentialError,
} from '../../lib/simulated-credentials'
import { USER_ROLE } from '../../../entities/user/model/user-role'
import { USER_STATUS } from '../../../entities/user/model/user-status'

function normalizeUserId(userId) {
  if (typeof userId !== 'string' || !userId.trim()) {
    throw new SimulatedCredentialError({
      code: 'VALIDATION_ERROR',
      message: 'userId é obrigatório para operar credenciais simuladas.',
    })
  }

  return userId.trim()
}

function normalizeCredential(value, fieldName) {
  if (
    typeof value !== 'string' ||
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

function digestCredential(credential) {
  const encoded = typeof btoa === 'function'
    ? btoa(credential)
    : Buffer.from(credential, 'utf8').toString('base64')

  return `sim:${encoded}`
}

function nowIso() {
  return new Date().toISOString()
}

function isNotFound(error) {
  return error instanceof JsonServerClientError && error.code === 'NOT_FOUND'
}

export function createJsonServerCredentialsStore(client = jsonServerClient) {
  async function findByUserId(userId) {
    const normalizedUserId = normalizeUserId(userId)

    try {
      const records = await client.get('/authCredentials', {
        query: { userId: normalizedUserId },
      })

      return Array.isArray(records) ? records[0] ?? null : records
    } catch (error) {
      if (isNotFound(error)) {
        return null
      }

      throw error
    }
  }

  async function setCredential({ userId, credential, confirmation }) {
    const normalizedUserId = normalizeUserId(userId)
    const normalizedCredential = normalizeCredential(credential, 'credential')
    const normalizedConfirmation = normalizeCredential(
      confirmation,
      'confirmation',
    )

    if (normalizedCredential !== normalizedConfirmation) {
      throw new SimulatedCredentialError({
        code: 'VALIDATION_ERROR',
        message: 'Confirmação de credencial diferente do valor informado.',
      })
    }

    const timestamp = nowIso()
    const payload = {
      userId: normalizedUserId,
      credentialDigest: digestCredential(normalizedCredential),
      updatedAt: timestamp,
    }
    const existing = await findByUserId(normalizedUserId)

    if (existing) {
      return client.patch(`/authCredentials/${existing.id}`, payload)
    }

    return client.post('/authCredentials', {
      id: `ac_${normalizedUserId}`,
      ...payload,
      createdAt: timestamp,
    })
  }

  return {
    async registerCredential(payload) {
      return setCredential(payload)
    },

    async resetCredential({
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

      return setCredential({ userId, credential, confirmation })
    },

    async verifyCredential({
      userId,
      credential,
      userStatus = USER_STATUS.active,
    }) {
      if (userStatus !== USER_STATUS.active) {
        return false
      }

      const record = await findByUserId(userId)
      if (!record) {
        return false
      }

      const normalizedCredential = normalizeCredential(credential, 'credential')
      return record.credentialDigest === digestCredential(normalizedCredential)
    },

    async invalidateCredential(userId) {
      const record = await findByUserId(userId)
      if (!record) {
        return null
      }

      return client.delete(`/authCredentials/${record.id}`)
    },

    async hasCredential(userId) {
      return Boolean(await findByUserId(userId))
    },
  }
}

export const jsonServerCredentialsStore = createJsonServerCredentialsStore()
