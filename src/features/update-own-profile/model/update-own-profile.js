import { JsonServerClientError } from '../../../shared/api/json-server/client'
import { jsonServerResources } from '../../../shared/api/json-server/resources'
import {
  canUpdateOwnProfile,
  getOwnProfileFields,
  sanitizeOwnProfilePatch,
} from '../../../entities/user/model/user-permissions'

export class UpdateOwnProfileError extends Error {
  constructor({ code, message, fieldErrors = {}, retryable = false, cause = null }) {
    super(message)
    this.name = 'UpdateOwnProfileError'
    this.code = code
    this.fieldErrors = fieldErrors
    this.retryable = retryable
    this.cause = cause
  }
}

function normalizePatch(patch = {}) {
  const allowed = sanitizeOwnProfilePatch(patch)
  const normalized = {}
  if (Object.hasOwn(allowed, 'displayName')) normalized.displayName = allowed.displayName.trim()
  if (Object.hasOwn(allowed, 'avatarUrl')) normalized.avatarUrl = typeof allowed.avatarUrl === 'string' && allowed.avatarUrl.trim() ? allowed.avatarUrl.trim() : null
  if (Object.hasOwn(allowed, 'bio')) normalized.bio = typeof allowed.bio === 'string' && allowed.bio.trim() ? allowed.bio.trim() : null
  return normalized
}

export async function updateOwnProfile({
  actor,
  userId,
  patch = {},
  resources = jsonServerResources,
} = {}) {
  const targetId = userId ?? actor?.userId ?? actor?.user?.id
  if (!canUpdateOwnProfile({ actor, targetUserId: targetId })) {
    throw new UpdateOwnProfileError({
      code: 'UNAUTHORIZED',
      message: 'Você só pode atualizar o próprio perfil.',
    })
  }

  const protectedFields = Object.keys(patch).filter(
    (field) => !getOwnProfileFields().includes(field),
  )
  if (protectedFields.length > 0) {
    throw new UpdateOwnProfileError({
      code: 'VALIDATION_ERROR',
      message: 'O perfil próprio só permite atualizar nome, avatar e bio.',
      fieldErrors: Object.fromEntries(
        protectedFields.map((field) => [field, 'Campo não permitido no perfil próprio.']),
      ),
    })
  }

  const normalized = normalizePatch(patch)
  try {
    return await resources.users.update(targetId, normalized)
  } catch (error) {
    if (error instanceof JsonServerClientError) {
      throw new UpdateOwnProfileError({
        code: error.code,
        message:
          error.code === 'VALIDATION_ERROR'
            ? 'Revise os dados do perfil.'
            : error.code === 'CONFLICT'
              ? 'O perfil foi alterado por outra operação. Recarregue e tente novamente.'
              : 'Não foi possível atualizar o perfil agora.',
        retryable: error.retryable,
        cause: error,
      })
    }
    throw new UpdateOwnProfileError({
      code: 'SERVER_ERROR',
      message: 'Não foi possível atualizar o perfil agora.',
      retryable: true,
      cause: error,
    })
  }
}

