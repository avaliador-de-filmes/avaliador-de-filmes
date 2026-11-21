import { JsonServerClientError } from '../../../shared/api/json-server/client'
import { jsonServerResources } from '../../../shared/api/json-server/resources'
import {
  canUpdateManagedUser,
  sanitizeManagedUserPatch,
} from '../../../entities/user/model/user-permissions'

export class ManageUsersError extends Error {
  constructor({ code, message, fieldErrors = {}, retryable = false, cause = null }) {
    super(message)
    this.name = 'ManageUsersError'
    this.code = code
    this.fieldErrors = fieldErrors
    this.retryable = retryable
    this.cause = cause
  }
}

export async function updateManagedUser({
  actor,
  userId,
  patch = {},
  expectedUpdatedAt,
  resources = jsonServerResources,
} = {}) {
  if (!canUpdateManagedUser({ actor })) {
    throw new ManageUsersError({
      code: 'UNAUTHORIZED',
      message: 'Somente operadores podem atualizar usuários.',
    })
  }

  const allowed = sanitizeManagedUserPatch(patch)
  const unknown = Object.keys(patch).filter((field) => !Object.hasOwn(allowed, field))
  if (unknown.length) {
    throw new ManageUsersError({
      code: 'VALIDATION_ERROR',
      message: 'O operador não pode alterar este campo.',
      fieldErrors: Object.fromEntries(
        unknown.map((field) => [field, 'Campo não permitido na gestão de usuários.']),
      ),
    })
  }

  try {
    return await resources.users.update(userId, allowed, { expectedUpdatedAt })
  } catch (error) {
    if (error instanceof JsonServerClientError) {
      throw new ManageUsersError({
        code: error.code,
        message:
          error.code === 'CONFLICT'
            ? 'Não foi possível salvar porque os dados foram alterados. Recarregue e tente novamente.'
            : error.code === 'VALIDATION_ERROR'
              ? 'Revise os dados do usuário.'
              : 'Não foi possível atualizar o usuário agora.',
        retryable: error.retryable,
        cause: error,
      })
    }
    throw new ManageUsersError({
      code: 'SERVER_ERROR',
      message: 'Não foi possível atualizar o usuário agora.',
      retryable: true,
      cause: error,
    })
  }
}

export const manageUsers = updateManagedUser

