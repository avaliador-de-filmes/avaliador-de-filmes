import { USER_ROLE } from '../../../entities/user/model/user-role'
import {
  USER_CONSTRAINTS,
  normalizeIdentityValue,
  validateUserSchema,
} from '../../../entities/user/model/user.schema'
import { USER_STATUS } from '../../../entities/user/model/user-status'
import { JsonServerClientError } from '../../../shared/api/json-server/client'
import { jsonServerResources } from '../../../shared/api/json-server/resources'
import { jsonServerCredentialsStore } from '../../../shared/api/json-server/auth-credentials'
import {
  AUTH_SESSION_MODE,
  authSessionGateway,
} from '../../../shared/lib/auth-session'
import {
  SIMULATED_CREDENTIAL_CONSTRAINTS,
} from '../../../shared/lib/simulated-credentials'

export const REGISTER_USER_ERROR_CODE = Object.freeze({
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  CONFLICT: 'CONFLICT',
  NETWORK_ERROR: 'NETWORK_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
})

export const REGISTER_USER_REDIRECT_PATH = '/login'

export class RegisterUserError extends Error {
  constructor({
    code,
    message,
    fieldErrors = {},
    retryable = false,
    details = null,
    cause = null,
  }) {
    super(message)
    this.name = 'RegisterUserError'
    this.code = code
    this.fieldErrors = fieldErrors
    this.retryable = retryable
    this.details = details
    this.cause = cause
  }
}

function nowIso() {
  return new Date().toISOString()
}

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function normalizeOptionalText(value) {
  if (value === null || value === undefined) {
    return null
  }

  if (typeof value !== 'string') {
    return value
  }

  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

function sanitizeFieldErrorMap(fieldErrors = {}) {
  return Object.entries(fieldErrors).reduce((acc, [field, message]) => {
    if (typeof message === 'string' && message.trim()) {
      acc[field] = message.trim()
    }
    return acc
  }, {})
}

function fromSchemaErrors(errors = []) {
  return errors.reduce((acc, entry) => {
    if (!entry || typeof entry !== 'object') {
      return acc
    }

    if (typeof entry.field !== 'string' || !entry.field.trim()) {
      return acc
    }

    if (typeof entry.message !== 'string' || !entry.message.trim()) {
      return acc
    }

    acc[entry.field] = entry.message.trim()
    return acc
  }, {})
}

function validateRegistrationPayload(payload = {}) {
  const normalized = {
    username: normalizeIdentityValue(payload.username),
    displayName: normalizeText(payload.displayName),
    email: normalizeIdentityValue(payload.email),
    avatarUrl: normalizeOptionalText(payload.avatarUrl),
    bio: normalizeOptionalText(payload.bio),
    credential:
      typeof payload.credential === 'string' ? payload.credential : '',
    credentialConfirmation:
      typeof payload.credentialConfirmation === 'string'
        ? payload.credentialConfirmation
        : '',
  }

  const schemaCandidate = {
    id: 'u_register_preview',
    username: normalized.username,
    displayName: normalized.displayName,
    email: normalized.email,
    avatarUrl: normalized.avatarUrl,
    bio: normalized.bio,
    status: USER_STATUS.active,
    role: USER_ROLE.user,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }

  const schemaValidation = validateUserSchema(schemaCandidate)
  const fieldErrors = fromSchemaErrors(schemaValidation.errors)

  if (
    normalized.credential.length < SIMULATED_CREDENTIAL_CONSTRAINTS.minLength ||
    normalized.credential.length > SIMULATED_CREDENTIAL_CONSTRAINTS.maxLength
  ) {
    fieldErrors.credential = `A credencial deve ter entre ${SIMULATED_CREDENTIAL_CONSTRAINTS.minLength} e ${SIMULATED_CREDENTIAL_CONSTRAINTS.maxLength} caracteres.`
  }

  if (!normalized.credentialConfirmation) {
    fieldErrors.credentialConfirmation = 'Confirme a credencial informada.'
  } else if (
    normalized.credentialConfirmation.length <
      SIMULATED_CREDENTIAL_CONSTRAINTS.minLength ||
    normalized.credentialConfirmation.length >
      SIMULATED_CREDENTIAL_CONSTRAINTS.maxLength
  ) {
    fieldErrors.credentialConfirmation = `A confirmação deve ter entre ${SIMULATED_CREDENTIAL_CONSTRAINTS.minLength} e ${SIMULATED_CREDENTIAL_CONSTRAINTS.maxLength} caracteres.`
  } else if (normalized.credential !== normalized.credentialConfirmation) {
    fieldErrors.credentialConfirmation =
      'A confirmação deve ser idêntica à credencial informada.'
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    payload: normalized,
    fieldErrors,
  }
}

async function assertNoIdentityConflict(resources, { username, email }) {
  const users = await resources.users.list()

  for (const user of users) {
    if (normalizeIdentityValue(user?.username) === username) {
      throw new RegisterUserError({
        code: REGISTER_USER_ERROR_CODE.CONFLICT,
        message: 'Este identificador já está em uso.',
        fieldErrors: { username: 'Este identificador já está em uso.' },
        retryable: false,
        details: { field: 'username' },
      })
    }

    if (normalizeIdentityValue(user?.email) === email) {
      throw new RegisterUserError({
        code: REGISTER_USER_ERROR_CODE.CONFLICT,
        message: 'Este e-mail já está em uso.',
        fieldErrors: { email: 'Este e-mail já está em uso.' },
        retryable: false,
        details: { field: 'email' },
      })
    }
  }
}

function mapGatewayError(error) {
  if (!(error instanceof JsonServerClientError)) {
    return new RegisterUserError({
      code: REGISTER_USER_ERROR_CODE.SERVER_ERROR,
      message: 'Não foi possível concluir o cadastro agora.',
      retryable: true,
      cause: error,
    })
  }

  if (error.code === 'CONFLICT') {
    const field = error?.details?.field === 'email' ? 'email' : 'username'
    const fieldErrors =
      field === 'email'
        ? { email: 'Este e-mail já está em uso.' }
        : { username: 'Este identificador já está em uso.' }

    return new RegisterUserError({
      code: REGISTER_USER_ERROR_CODE.CONFLICT,
      message:
        field === 'email'
          ? 'Este e-mail já está em uso.'
          : 'Este identificador já está em uso.',
      fieldErrors,
      retryable: false,
      details: { field },
      cause: error,
    })
  }

  if (error.code === 'VALIDATION_ERROR') {
    const schemaFieldErrors = sanitizeFieldErrorMap(
      fromSchemaErrors(error?.details?.errors),
    )
    const fallbackField =
      error?.details?.field && typeof error.details.field === 'string'
        ? { [error.details.field]: error.message }
        : {}

    return new RegisterUserError({
      code: REGISTER_USER_ERROR_CODE.VALIDATION_ERROR,
      message: 'Revise os dados do cadastro para continuar.',
      fieldErrors: {
        ...fallbackField,
        ...schemaFieldErrors,
      },
      retryable: false,
      details: error.details ?? null,
      cause: error,
    })
  }

  if (error.code === 'NETWORK_ERROR' || error.code === 'SERVER_ERROR') {
    return new RegisterUserError({
      code: error.code,
      message:
        'Falha de comunicação ao criar sua conta. Tente novamente sem reenviar a credencial em mensagens.',
      retryable: true,
      details: error.details ?? null,
      cause: error,
    })
  }

  return new RegisterUserError({
    code: REGISTER_USER_ERROR_CODE.SERVER_ERROR,
    message: 'Não foi possível concluir o cadastro agora.',
    retryable: true,
    details: error.details ?? null,
    cause: error,
  })
}

export async function registerUser({
  payload = {},
  resources = jsonServerResources,
  credentialsStore = jsonServerCredentialsStore,
  sessionGateway = authSessionGateway,
} = {}) {
  const validation = validateRegistrationPayload(payload)

  if (!validation.valid) {
    throw new RegisterUserError({
      code: REGISTER_USER_ERROR_CODE.VALIDATION_ERROR,
      message: 'Revise os campos obrigatórios para continuar.',
      fieldErrors: sanitizeFieldErrorMap(validation.fieldErrors),
      retryable: false,
    })
  }

  try {
    await assertNoIdentityConflict(resources, validation.payload)

    const createdUser = await resources.users.create({
      username: validation.payload.username,
      displayName: validation.payload.displayName,
      email: validation.payload.email,
      avatarUrl: validation.payload.avatarUrl,
      bio: validation.payload.bio,
    })

    await credentialsStore.registerCredential({
      userId: createdUser.id,
      credential: validation.payload.credential,
      confirmation: validation.payload.credentialConfirmation,
    })

    if (typeof sessionGateway?.setVisitorMode === 'function') {
      sessionGateway.setVisitorMode()
    }

    return {
      user: createdUser,
      sessionMode: AUTH_SESSION_MODE.visitor,
      redirectTo: REGISTER_USER_REDIRECT_PATH,
      redirectState: {
        registration: {
          identifier: createdUser.username,
          message: 'Conta criada com sucesso. Faça login para continuar.',
        },
      },
    }
  } catch (error) {
    if (error instanceof RegisterUserError) {
      throw error
    }

    throw mapGatewayError(error)
  }
}

export function getRegistrationFieldConstraints() {
  return {
    usernameMin: USER_CONSTRAINTS.usernameMin,
    usernameMax: USER_CONSTRAINTS.usernameMax,
    displayNameMin: USER_CONSTRAINTS.displayNameMin,
    displayNameMax: USER_CONSTRAINTS.displayNameMax,
    bioMax: USER_CONSTRAINTS.bioMax,
    credentialMin: SIMULATED_CREDENTIAL_CONSTRAINTS.minLength,
    credentialMax: SIMULATED_CREDENTIAL_CONSTRAINTS.maxLength,
  }
}

