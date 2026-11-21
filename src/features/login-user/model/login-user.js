import { normalizeIdentityValue } from '../../../entities/user/model/user.schema'
import { canAuthenticateUser } from '../../../entities/user/model/user-status'
import { JsonServerClientError } from '../../../shared/api/json-server/client'
import { jsonServerResources } from '../../../shared/api/json-server/resources'
import { jsonServerCredentialsStore } from '../../../shared/api/json-server/auth-credentials'
import {
  AUTH_SESSION_MODE,
  authSessionGateway,
} from '../../../shared/lib/auth-session'
import {
  SimulatedCredentialError,
} from '../../../shared/lib/simulated-credentials'

export const LOGIN_USER_ERROR_CODE = Object.freeze({
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  NETWORK_ERROR: 'NETWORK_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
})

export const LOGIN_USER_REDIRECT_PATH = '/profile'

const GENERIC_INVALID_LOGIN_MESSAGE =
  'Credenciais inválidas. Verifique seus dados e tente novamente.'

export class LoginUserError extends Error {
  constructor({
    code,
    message,
    fieldErrors = {},
    retryable = false,
    details = null,
    cause = null,
  }) {
    super(message)
    this.name = 'LoginUserError'
    this.code = code
    this.fieldErrors = fieldErrors
    this.retryable = retryable
    this.details = details
    this.cause = cause
  }
}

function normalizeCredentialInput(credential) {
  return typeof credential === 'string' ? credential : ''
}

function validateLoginPayload(payload = {}) {
  const normalized = {
    identifier: normalizeIdentityValue(payload.identifier),
    credential: normalizeCredentialInput(payload.credential),
  }

  const fieldErrors = {}

  if (!normalized.identifier) {
    fieldErrors.identifier = 'Informe seu identificador ou e-mail.'
  }

  if (!normalized.credential) {
    fieldErrors.credential = 'Informe sua credencial.'
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    payload: normalized,
    fieldErrors,
  }
}

function mapLoginGatewayError(error) {
  if (!(error instanceof JsonServerClientError)) {
    return new LoginUserError({
      code: LOGIN_USER_ERROR_CODE.SERVER_ERROR,
      message: 'Não foi possível concluir o login agora.',
      retryable: true,
      cause: error,
    })
  }

  if (error.code === 'NETWORK_ERROR' || error.code === 'SERVER_ERROR') {
    return new LoginUserError({
      code: error.code,
      message:
        'Falha de comunicação ao validar o login. Tente novamente em instantes.',
      retryable: true,
      details: error.details ?? null,
      cause: error,
    })
  }

  return new LoginUserError({
    code: LOGIN_USER_ERROR_CODE.SERVER_ERROR,
    message: 'Não foi possível concluir o login agora.',
    retryable: true,
    details: error.details ?? null,
    cause: error,
  })
}

function createInvalidCredentialError() {
  return new LoginUserError({
    code: LOGIN_USER_ERROR_CODE.INVALID_CREDENTIALS,
    message: GENERIC_INVALID_LOGIN_MESSAGE,
    fieldErrors: {
      credential: GENERIC_INVALID_LOGIN_MESSAGE,
    },
    retryable: false,
  })
}

export async function loginUser({
  payload = {},
  resources = jsonServerResources,
  credentialsStore = jsonServerCredentialsStore,
  sessionGateway = authSessionGateway,
} = {}) {
  const validation = validateLoginPayload(payload)

  if (!validation.valid) {
    throw new LoginUserError({
      code: LOGIN_USER_ERROR_CODE.VALIDATION_ERROR,
      message: 'Revise os campos obrigatórios para continuar.',
      fieldErrors: validation.fieldErrors,
      retryable: false,
    })
  }

  try {
    const user = await resources.users.findByLoginIdentifier(
      validation.payload.identifier,
    )

    if (!user || !canAuthenticateUser(user)) {
      throw createInvalidCredentialError()
    }

    let hasValidCredential = false

    try {
      hasValidCredential = await credentialsStore.verifyCredential({
        userId: user.id,
        credential: validation.payload.credential,
        userStatus: user.status,
      })
    } catch (error) {
      if (error instanceof SimulatedCredentialError) {
        throw createInvalidCredentialError()
      }

      throw error
    }

    if (!hasValidCredential) {
      throw createInvalidCredentialError()
    }

    sessionGateway.setAuthenticatedSession(user.id)

    return {
      user,
      sessionMode: AUTH_SESSION_MODE.authenticated,
      redirectTo: LOGIN_USER_REDIRECT_PATH,
    }
  } catch (error) {
    if (error instanceof LoginUserError) {
      throw error
    }

    throw mapLoginGatewayError(error)
  }
}

