import { isOperatorRole, USER_ROLE } from './user-role'

export const ACTOR_KIND = Object.freeze({
  visitor: 'visitor',
  user: 'user',
  operator: 'operator',
})

const OWN_PROFILE_FIELDS = Object.freeze(['displayName', 'avatarUrl', 'bio'])
const MANAGED_PROFILE_FIELDS = Object.freeze([
  'username',
  'displayName',
  'email',
  'avatarUrl',
  'bio',
])
const ADMIN_PROJECTION_FIELDS = Object.freeze([
  'id',
  'username',
  'displayName',
  'email',
  'status',
  'role',
  'createdAt',
  'updatedAt',
])
const SELF_PROJECTION_FIELDS = Object.freeze([
  'id',
  'username',
  'displayName',
  'email',
  'avatarUrl',
  'bio',
])

export class UserPermissionError extends Error {
  constructor({ code, message }) {
    super(message)
    this.name = 'UserPermissionError'
    this.code = code
  }
}

export function resolveActor(input = {}) {
  const session = input?.session ?? null
  const role = input?.role ?? session?.user?.role ?? USER_ROLE.user
  const userId = input?.userId ?? session?.userId ?? session?.user?.id ?? null
  const isAuthenticated =
    typeof input?.isAuthenticated === 'boolean'
      ? input.isAuthenticated
      : Boolean(session?.isAuthenticated)

  if (!isAuthenticated) {
    return {
      kind: ACTOR_KIND.visitor,
      role: null,
      userId: null,
      isAuthenticated: false,
    }
  }

  return {
    kind: isOperatorRole(role) ? ACTOR_KIND.operator : ACTOR_KIND.user,
    role: isOperatorRole(role) ? USER_ROLE.operator : USER_ROLE.user,
    userId: typeof userId === 'string' && userId.trim() ? userId.trim() : null,
    isAuthenticated: true,
  }
}

export function canReadAdminUsers(actorInput) {
  const actor = resolveActor(actorInput)
  return actor.kind === ACTOR_KIND.operator
}

export function canReadUser({ actor: actorInput, targetUserId }) {
  const actor = resolveActor(actorInput)
  const targetId =
    typeof targetUserId === 'string' && targetUserId.trim()
      ? targetUserId.trim()
      : null

  if (!targetId) {
    return false
  }

  if (actor.kind === ACTOR_KIND.operator) {
    return true
  }

  return actor.kind === ACTOR_KIND.user && actor.userId === targetId
}

export function canUpdateOwnProfile({ actor: actorInput, targetUserId }) {
  const actor = resolveActor(actorInput)
  return actor.kind === ACTOR_KIND.user && actor.userId === targetUserId
}

export function canUpdateManagedUser({ actor: actorInput }) {
  const actor = resolveActor(actorInput)
  return actor.kind === ACTOR_KIND.operator
}

export function getOwnProfileFields() {
  return [...OWN_PROFILE_FIELDS]
}

export function getManagedProfileFields() {
  return [...MANAGED_PROFILE_FIELDS]
}

function sanitizePatch(patch, allowedFields) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    return {}
  }

  return allowedFields.reduce((acc, field) => {
    if (Object.prototype.hasOwnProperty.call(patch, field)) {
      acc[field] = patch[field]
    }

    return acc
  }, {})
}

export function sanitizeOwnProfilePatch(patch) {
  return sanitizePatch(patch, OWN_PROFILE_FIELDS)
}

export function sanitizeManagedUserPatch(patch) {
  return sanitizePatch(patch, MANAGED_PROFILE_FIELDS)
}

function projectByFields(user, fields) {
  if (!user || typeof user !== 'object') {
    return null
  }

  return fields.reduce((acc, field) => {
    if (Object.prototype.hasOwnProperty.call(user, field)) {
      acc[field] = user[field]
    } else {
      acc[field] = null
    }

    return acc
  }, {})
}

export function getAdminProjectionFields() {
  return [...ADMIN_PROJECTION_FIELDS]
}

export function getSelfProjectionFields() {
  return [...SELF_PROJECTION_FIELDS]
}

export function projectUserForAdmin(user) {
  return projectByFields(user, ADMIN_PROJECTION_FIELDS)
}

export function projectUserForSelf(user) {
  return projectByFields(user, SELF_PROJECTION_FIELDS)
}

export function normalizeUserSearchTerm(term) {
  return typeof term === 'string' ? term.trim().toLowerCase() : ''
}

export function matchesUserSearch(user, term) {
  const normalizedTerm = normalizeUserSearchTerm(term)

  if (!normalizedTerm) {
    return true
  }

  const candidates = [user?.displayName, user?.username, user?.email]
    .filter((value) => typeof value === 'string')
    .map((value) => value.toLowerCase())

  return candidates.some((value) => value.includes(normalizedTerm))
}

export function canDeactivateUser({
  actor: actorInput,
  targetUserId,
  targetRole,
  activeOperatorIds = [],
}) {
  const actor = resolveActor(actorInput)
  const targetId =
    typeof targetUserId === 'string' && targetUserId.trim()
      ? targetUserId.trim()
      : null
  const normalizedOperatorIds = Array.from(
    new Set(
      (Array.isArray(activeOperatorIds) ? activeOperatorIds : [])
        .map((id) => (typeof id === 'string' ? id.trim() : ''))
        .filter(Boolean),
    ),
  )

  if (actor.kind !== ACTOR_KIND.operator) {
    return { allowed: false, reason: 'UNAUTHORIZED' }
  }

  if (!targetId) {
    return { allowed: false, reason: 'INVALID_TARGET' }
  }

  if (!actor.userId || actor.userId === targetId) {
    return { allowed: false, reason: 'SELF_DEACTIVATION_FORBIDDEN' }
  }

  if (isOperatorRole(targetRole) && normalizedOperatorIds.length <= 1) {
    return { allowed: false, reason: 'LAST_OPERATOR_FORBIDDEN' }
  }

  return { allowed: true, reason: null }
}

export function assertCanDeactivateUser(input) {
  const result = canDeactivateUser(input)

  if (result.allowed) {
    return true
  }

  const messageByReason = {
    UNAUTHORIZED: 'Somente operadores podem desativar contas.',
    INVALID_TARGET: 'Conta alvo inválida para desativação.',
    SELF_DEACTIVATION_FORBIDDEN: 'Operador não pode desativar a própria conta.',
    LAST_OPERATOR_FORBIDDEN:
      'Não é permitido desativar o último operador ativo.',
  }

  throw new UserPermissionError({
    code: result.reason ?? 'UNAUTHORIZED',
    message:
      messageByReason[result.reason] ?? 'Operação de desativação não permitida.',
  })
}

