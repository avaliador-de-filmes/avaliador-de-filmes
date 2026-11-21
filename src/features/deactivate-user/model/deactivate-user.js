import { JsonServerClientError } from '../../../shared/api/json-server/client'
import { jsonServerResources } from '../../../shared/api/json-server/resources'
import { assertCanDeactivateUser } from '../../../entities/user/model/user-permissions'
import { USER_STATUS } from '../../../entities/user/model/user-status'
import { jsonServerCredentialsStore } from '../../../shared/api/json-server/auth-credentials'
import { authSessionGateway } from '../../../shared/lib/auth-session'

export class DeactivateUserError extends Error {
  constructor({ code, message, retryable = false, cause = null }) {
    super(message)
    this.name = 'DeactivateUserError'
    this.code = code
    this.retryable = retryable
    this.cause = cause
  }
}

export async function deactivateUser({
  actor,
  targetUserId,
  expectedUpdatedAt,
  resources = jsonServerResources,
  credentialsStore = jsonServerCredentialsStore,
  sessionGateway = authSessionGateway,
  confirmed = false,
} = {}) {
  if (!confirmed) {
    throw new DeactivateUserError({
      code: 'CONFIRMATION_REQUIRED',
      message: 'Confirme a desativação para continuar.',
    })
  }

  if (!actor?.isAuthenticated || actor?.role !== 'operator') {
    throw new DeactivateUserError({
      code: 'UNAUTHORIZED',
      message: 'Somente operadores podem desativar contas.',
    })
  }

  const target = await resources.users.getById(targetUserId)
  if (!target) {
    throw new DeactivateUserError({
      code: 'NOT_FOUND',
      message: 'Usuário não encontrado para desativação.',
    })
  }

  const activeOperatorIds = await resources.users.listActiveOperatorIds()
  try {
    assertCanDeactivateUser({
      actor,
      targetUserId,
      targetRole: target.role,
      activeOperatorIds,
    })
  } catch (error) {
    throw new DeactivateUserError({
      code: error.code ?? 'UNAUTHORIZED',
      message: error.message,
      cause: error,
    })
  }

  try {
    const updated = await resources.users.deactivate(targetUserId, {
      expectedUpdatedAt: expectedUpdatedAt ?? target.updatedAt,
    })
    if (updated?.status !== USER_STATUS.disabled) {
      throw new Error('A API não confirmou a desativação.')
    }
    try {
      await credentialsStore.invalidateCredential(targetUserId)
    } catch (credentialError) {
      // A disabled account cannot authenticate even if credential cleanup is
      // temporarily unavailable. Keep the account state transition durable.
      if (!(credentialError instanceof JsonServerClientError)) {
        throw credentialError
      }
    }
    if (sessionGateway.getStoredUserId?.() === targetUserId) {
      sessionGateway.setVisitorMode()
    }
    return updated
  } catch (error) {
    if (error instanceof DeactivateUserError) throw error
    if (error instanceof JsonServerClientError) {
      throw new DeactivateUserError({
        code: error.code,
        message:
          error.code === 'CONFLICT'
            ? 'A conta mudou antes da confirmação. Recarregue a lista e tente novamente.'
            : 'Não foi possível desativar a conta agora.',
        retryable: error.retryable,
        cause: error,
      })
    }
    throw new DeactivateUserError({
      code: 'SERVER_ERROR',
      message: 'Não foi possível desativar a conta agora.',
      retryable: true,
      cause: error,
    })
  }
}

