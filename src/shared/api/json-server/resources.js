import { JsonServerClientError, jsonServerClient } from './client'
import {
  normalizeIdentityValue,
  validateUserSchema,
} from '../../../entities/user/model/user.schema'
import { USER_ROLE } from '../../../entities/user/model/user-role'
import { USER_STATUS } from '../../../entities/user/model/user-status'
import {
  canReadAdminUsers,
  canReadUser,
  matchesUserSearch,
  normalizeUserSearchTerm,
  projectUserForAdmin,
  projectUserForSelf,
} from '../../../entities/user/model/user-permissions'
import { createJsonServerCredentialsStore } from './auth-credentials'

function nowIso() {
  return new Date().toISOString()
}

function assertRequiredString(value, fieldName) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new TypeError(`Campo obrigatório inválido: ${fieldName}`)
  }

  return value.trim()
}

function withDefaultTimestamps(payload) {
  const timestamp = nowIso()

  return {
    ...payload,
    createdAt: payload.createdAt ?? timestamp,
    updatedAt: payload.updatedAt ?? timestamp,
  }
}

function withUpdatedAt(payload) {
  return {
    ...payload,
    updatedAt: payload.updatedAt ?? nowIso(),
  }
}

function notFoundToNull(error) {
  if (error instanceof JsonServerClientError && error.code === 'NOT_FOUND') {
    return null
  }

  throw error
}

const USER_SENSITIVE_KEYS = Object.freeze([
  'credential',
  'credentialDigest',
  'password',
  'passwordHash',
  'credentialConfirmation',
  'confirmation',
])

const USER_PROTECTED_KEYS = Object.freeze(['status', 'role', 'createdAt', 'updatedAt'])

function createGatewayError({
  code,
  message,
  details = null,
  status = null,
  retryable = false,
}) {
  return new JsonServerClientError({
    code,
    message,
    details,
    status,
    retryable,
  })
}

function createValidationError(message, details = null) {
  return createGatewayError({
    code: 'VALIDATION_ERROR',
    message,
    details,
    status: 422,
    retryable: false,
  })
}

function createConflictError(message, details = null) {
  return createGatewayError({
    code: 'CONFLICT',
    message,
    details,
    status: 409,
    retryable: false,
  })
}

function createNotFoundError(message, details = null) {
  return createGatewayError({
    code: 'NOT_FOUND',
    message,
    details,
    status: 404,
    retryable: false,
  })
}

function createUnauthorizedError(
  message = 'Você não possui permissão para esta operação.',
  details = null,
) {
  return createGatewayError({
    code: 'UNAUTHORIZED',
    message,
    details,
    status: 403,
    retryable: false,
  })
}

function assertNoSensitiveCredentialFields(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return
  }

  for (const key of USER_SENSITIVE_KEYS) {
    if (Object.prototype.hasOwnProperty.call(payload, key)) {
      throw createValidationError(
        'Credencial não pertence ao recurso users.',
        { field: key },
      )
    }
  }
}

function toOptionalTrimmedString(value) {
  if (value === null || value === undefined) {
    return null
  }

  if (typeof value !== 'string') {
    return value
  }

  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

function sanitizeUserForResponse(user) {
  if (!user || typeof user !== 'object') {
    return user
  }

  const sanitized = { ...user }

  for (const key of USER_SENSITIVE_KEYS) {
    delete sanitized[key]
  }

  return sanitized
}

function toValidationError(validationResult) {
  return createValidationError('Dados inválidos para usuário.', {
    errors: validationResult?.errors ?? [],
  })
}

function generateUserId() {
  return `u_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

function findUserIdentityConflict({
  users = [],
  username,
  email,
  excludeUserId = null,
}) {
  const normalizedUsername = normalizeIdentityValue(username)
  const normalizedEmail = normalizeIdentityValue(email)
  const normalizedExcludeId =
    typeof excludeUserId === 'string' && excludeUserId.trim()
      ? excludeUserId.trim()
      : null

  for (const user of users) {
    if (!user || typeof user !== 'object') {
      continue
    }

    if (normalizedExcludeId && user.id === normalizedExcludeId) {
      continue
    }

    if (
      normalizedUsername &&
      normalizeIdentityValue(user.username) === normalizedUsername
    ) {
      return { field: 'username' }
    }

    if (normalizedEmail && normalizeIdentityValue(user.email) === normalizedEmail) {
      return { field: 'email' }
    }
  }

  return null
}

function createUserIdentityConflictError(field) {
  if (field === 'email') {
    return createConflictError('Este e-mail já está em uso.', { field: 'email' })
  }

  return createConflictError('Este identificador já está em uso.', {
    field: 'username',
  })
}

function createCatalogItemsGateway(client) {
  return {
    listByUser(userId) {
      return client.get('/catalogItems', {
        query: { userId: assertRequiredString(userId, 'userId') },
      })
    },

    list(query = {}) {
      return client.get('/catalogItems', { query })
    },

    async findByUserAndMedia({ userId, mediaId }) {
      const [item] = await client.get('/catalogItems', {
        query: {
          userId: assertRequiredString(userId, 'userId'),
          mediaId: assertRequiredString(mediaId, 'mediaId'),
        },
      })

      return item ?? null
    },

    create(payload) {
      const userId = assertRequiredString(payload?.userId, 'userId')
      const mediaId = assertRequiredString(payload?.mediaId, 'mediaId')
      const status = assertRequiredString(
        payload?.status ?? 'want_to_watch',
        'status',
      )

      return client.post(
        '/catalogItems',
        withDefaultTimestamps({
          userId,
          mediaId,
          status,
        }),
      )
    },

    update(id, patch = {}) {
      return client.patch(
        `/catalogItems/${assertRequiredString(id, 'id')}`,
        withUpdatedAt(patch),
      )
    },

    updateStatus({ id, status }) {
      return client.patch(`/catalogItems/${assertRequiredString(id, 'id')}`, {
        status: assertRequiredString(status, 'status'),
        updatedAt: nowIso(),
      })
    },

    remove(id) {
      return client.delete(`/catalogItems/${assertRequiredString(id, 'id')}`)
    },
  }
}

function createRatingsGateway(client) {
  return {
    listByMedia(mediaId) {
      return client.get('/ratings', {
        query: { mediaId: assertRequiredString(mediaId, 'mediaId') },
      })
    },

    listByUser(userId) {
      return client.get('/ratings', {
        query: { userId: assertRequiredString(userId, 'userId') },
      })
    },

    list(query = {}) {
      return client.get('/ratings', { query })
    },

    async findByUserAndMedia({ userId, mediaId }) {
      const [rating] = await client.get('/ratings', {
        query: {
          userId: assertRequiredString(userId, 'userId'),
          mediaId: assertRequiredString(mediaId, 'mediaId'),
        },
      })

      return rating ?? null
    },

    create(payload) {
      const userId = assertRequiredString(payload?.userId, 'userId')
      const mediaId = assertRequiredString(payload?.mediaId, 'mediaId')
      const value = Number(payload?.value)

      return client.post(
        '/ratings',
        withDefaultTimestamps({
          userId,
          mediaId,
          value,
        }),
      )
    },

    update(id, patch = {}) {
      return client.patch(
        `/ratings/${assertRequiredString(id, 'id')}`,
        withUpdatedAt(patch),
      )
    },

    updateValue({ id, value }) {
      return client.patch(`/ratings/${assertRequiredString(id, 'id')}`, {
        value: Number(value),
        updatedAt: nowIso(),
      })
    },

    remove(id) {
      return client.delete(`/ratings/${assertRequiredString(id, 'id')}`)
    },
  }
}

function createReviewsGateway(client) {
  return {
    async listByMedia(mediaId, options = {}) {
      const reviews = await client.get('/reviews', {
        query: { mediaId: assertRequiredString(mediaId, 'mediaId') },
      })

      if (options.includeDeleted) {
        return reviews
      }

      return reviews.filter((review) => !review?.isDeleted)
    },

    list(query = {}) {
      return client.get('/reviews', { query })
    },

    async findByUserAndMedia({ userId, mediaId, includeDeleted = true }) {
      const reviews = await client.get('/reviews', {
        query: {
          userId: assertRequiredString(userId, 'userId'),
          mediaId: assertRequiredString(mediaId, 'mediaId'),
        },
      })

      if (includeDeleted) {
        return reviews[0] ?? null
      }

      return reviews.find((review) => !review?.isDeleted) ?? null
    },

    create(payload) {
      const userId = assertRequiredString(payload?.userId, 'userId')
      const mediaId = assertRequiredString(payload?.mediaId, 'mediaId')
      const content = assertRequiredString(payload?.content, 'content')
      const timestamp = nowIso()

      return client.post('/reviews', {
        userId,
        mediaId,
        content,
        isDeleted: false,
        createdAt: timestamp,
        updatedAt: timestamp,
        publishedAt: payload?.publishedAt ?? timestamp,
      })
    },

    update(id, patch = {}) {
      return client.patch(
        `/reviews/${assertRequiredString(id, 'id')}`,
        withUpdatedAt(patch),
      )
    },

    updateContent({ id, content }) {
      return client.patch(`/reviews/${assertRequiredString(id, 'id')}`, {
        content: assertRequiredString(content, 'content'),
        updatedAt: nowIso(),
      })
    },

    async remove(id, options = {}) {
      const reviewId = assertRequiredString(id, 'id')

      if (options.softDelete) {
        return client.patch(`/reviews/${reviewId}`, {
          isDeleted: true,
          updatedAt: nowIso(),
        })
      }

      return client.delete(`/reviews/${reviewId}`)
    },
  }
}

function createUsersGateway(client) {
  function normalizeUserCreatePayload(payload = {}) {
    const timestamp = nowIso()
    const candidate = {
      id: payload?.id
        ? assertRequiredString(payload.id, 'id')
        : generateUserId(),
      username: normalizeIdentityValue(payload?.username),
      displayName:
        typeof payload?.displayName === 'string'
          ? payload.displayName.trim()
          : '',
      email: normalizeIdentityValue(payload?.email),
      avatarUrl: toOptionalTrimmedString(payload?.avatarUrl),
      bio: toOptionalTrimmedString(payload?.bio),
      status: USER_STATUS.active,
      role: USER_ROLE.user,
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    const validation = validateUserSchema(candidate)
    if (!validation.valid) {
      throw toValidationError(validation)
    }

    return validation.value
  }

  function normalizeUserPatchPayload(existingUser, patch = {}) {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
      throw createValidationError('Patch de usuário inválido.')
    }

    const normalizedPatch = {}

    if (Object.prototype.hasOwnProperty.call(patch, 'username')) {
      normalizedPatch.username = normalizeIdentityValue(patch.username)
    }

    if (Object.prototype.hasOwnProperty.call(patch, 'displayName')) {
      normalizedPatch.displayName = assertRequiredString(
        patch.displayName,
        'displayName',
      )
    }

    if (Object.prototype.hasOwnProperty.call(patch, 'email')) {
      normalizedPatch.email = normalizeIdentityValue(patch.email)
    }

    if (Object.prototype.hasOwnProperty.call(patch, 'avatarUrl')) {
      normalizedPatch.avatarUrl = toOptionalTrimmedString(patch.avatarUrl)
    }

    if (Object.prototype.hasOwnProperty.call(patch, 'bio')) {
      normalizedPatch.bio = toOptionalTrimmedString(patch.bio)
    }

    for (const key of USER_PROTECTED_KEYS) {
      if (Object.prototype.hasOwnProperty.call(patch, key)) {
        throw createValidationError(
          `O campo ${key} não pode ser alterado por patch de usuário.`,
          { field: key },
        )
      }
    }

    const nextCandidate = {
      ...existingUser,
      ...normalizedPatch,
      updatedAt: nowIso(),
    }

    const validation = validateUserSchema(nextCandidate)
    if (!validation.valid) {
      throw toValidationError(validation)
    }

    return {
      patch: {
        ...normalizedPatch,
        updatedAt: validation.value.updatedAt,
      },
      validated: validation.value,
    }
  }

  return {
    async list(query = {}) {
      const normalizedQuery = { ...query }

      if (Object.prototype.hasOwnProperty.call(normalizedQuery, 'q')) {
        normalizedQuery.q =
          typeof normalizedQuery.q === 'string' ? normalizedQuery.q.trim() : ''
      }

      const users = await client.get('/users', { query: normalizedQuery })
      return Array.isArray(users) ? users.map(sanitizeUserForResponse) : []
    },

    async listForActor({ actor, term = '', query = {} } = {}) {
      if (!canReadAdminUsers(actor)) {
        throw createUnauthorizedError(
          'Você não possui permissão para consultar usuários.',
        )
      }

      const candidateTerm =
        term ||
        (typeof query?.q === 'string'
          ? query.q
          : typeof query?.term === 'string'
            ? query.term
            : '')
      const normalizedTerm = normalizeUserSearchTerm(candidateTerm)
      const users = await this.list()
      const filtered = normalizedTerm
        ? users.filter((user) => matchesUserSearch(user, normalizedTerm))
        : users

      return filtered.map((user) => projectUserForAdmin(user))
    },

    async getById(id) {
      try {
        const user = await client.get(`/users/${assertRequiredString(id, 'id')}`)
        return sanitizeUserForResponse(user)
      } catch (error) {
        return notFoundToNull(error)
      }
    },

    async getByIdForActor({ actor, id }) {
      const userId = assertRequiredString(id, 'id')
      const user = await this.getById(userId)

      if (canReadAdminUsers(actor)) {
        if (!user) {
          throw createNotFoundError('Usuário não encontrado.', { id: userId })
        }

        return projectUserForAdmin(user)
      }

      if (!canReadUser({ actor, targetUserId: userId })) {
        throw createUnauthorizedError(
          'Você não possui permissão para consultar este usuário.',
        )
      }

      if (!user) {
        throw createNotFoundError('Usuário não encontrado.', { id: userId })
      }

      return projectUserForSelf(user)
    },

    async listByIds(ids = []) {
      const uniqueIds = Array.from(new Set(ids.map((id) => String(id).trim()))).filter(
        Boolean,
      )

      const results = await Promise.all(uniqueIds.map((id) => this.getById(id)))

      return results.filter(Boolean)
    },

    async create(payload = {}) {
      assertNoSensitiveCredentialFields(payload)
      const normalized = normalizeUserCreatePayload(payload)
      const users = await this.list()
      const identityConflict = findUserIdentityConflict({
        users,
        username: normalized.username,
        email: normalized.email,
      })

      if (identityConflict) {
        throw createUserIdentityConflictError(identityConflict.field)
      }

      const created = await client.post('/users', normalized)
      return sanitizeUserForResponse(created)
    },

    async update(id, patch = {}, options = {}) {
      assertNoSensitiveCredentialFields(patch)
      const userId = assertRequiredString(id, 'id')
      const existing = await this.getById(userId)

      if (!existing) {
        throw createNotFoundError('Usuário não encontrado para atualização.', {
          id: userId,
        })
      }

      if (
        options.expectedUpdatedAt &&
        existing.updatedAt !== options.expectedUpdatedAt
      ) {
        throw createConflictError('Dados desatualizados para atualização.', {
          field: 'updatedAt',
        })
      }

      const normalized = normalizeUserPatchPayload(existing, patch)
      const users = await this.list()
      const identityConflict = findUserIdentityConflict({
        users,
        username: normalized.validated.username,
        email: normalized.validated.email,
        excludeUserId: userId,
      })

      if (identityConflict) {
        throw createUserIdentityConflictError(identityConflict.field)
      }

      const updated = await client.patch(`/users/${userId}`, normalized.patch)
      return sanitizeUserForResponse(updated)
    },

    async deactivate(id, options = {}) {
      const userId = assertRequiredString(id, 'id')
      const existing = await this.getById(userId)

      if (!existing) {
        throw createNotFoundError('Usuário não encontrado para desativação.', {
          id: userId,
        })
      }

      if (
        options.expectedUpdatedAt &&
        existing.updatedAt !== options.expectedUpdatedAt
      ) {
        throw createConflictError('Conflito de versão na desativação.', {
          field: 'updatedAt',
        })
      }

      if (existing.status === USER_STATUS.disabled) {
        return existing
      }

      const updated = await client.patch(`/users/${userId}`, {
        status: USER_STATUS.disabled,
        updatedAt: nowIso(),
      })

      return sanitizeUserForResponse(updated)
    },

    async findByUsernameOrEmail(identity) {
      const normalizedIdentity = normalizeIdentityValue(identity)

      if (!normalizedIdentity) {
        return null
      }

      const users = await this.list()
      const user =
        users.find((item) => item?.username === normalizedIdentity) ??
        users.find((item) => item?.email === normalizedIdentity) ??
        null

      return sanitizeUserForResponse(user)
    },

    findByLoginIdentifier(identity) {
      return this.findByUsernameOrEmail(identity)
    },

    async search(term = '') {
      const normalizedTerm =
        typeof term === 'string' ? term.trim().toLowerCase() : ''

      if (!normalizedTerm) {
        return this.list()
      }

      const users = await this.list()
      return users.filter((user) =>
        [user?.displayName, user?.username, user?.email]
          .filter((value) => typeof value === 'string')
          .some((value) => value.toLowerCase().includes(normalizedTerm)),
      )
    },

    searchForActor({ actor, term = '' } = {}) {
      return this.listForActor({ actor, term })
    },

    async listActiveOperatorIds() {
      const users = await this.list()
      return users
        .filter(
          (user) =>
            user?.role === USER_ROLE.operator &&
            user?.status === USER_STATUS.active &&
            typeof user?.id === 'string',
        )
        .map((user) => user.id)
    },
  }
}

function createMediaGateway(client) {
  return {
    list(query = {}) {
      return client.get('/media', { query })
    },

    async getById(id) {
      try {
        return await client.get(`/media/${assertRequiredString(id, 'id')}`)
      } catch (error) {
        return notFoundToNull(error)
      }
    },

    findById(id) {
      return this.getById(id)
    },

    async listByIds(ids = []) {
      const uniqueIds = Array.from(new Set(ids.map((id) => String(id).trim()))).filter(
        Boolean,
      )

      const results = await Promise.all(
        uniqueIds.map((id) =>
          this.getById(id).catch((error) => {
            if (
              error instanceof JsonServerClientError &&
              error.code === 'NOT_FOUND'
            ) {
              return null
            }

            throw error
          }),
        ),
      )

      return results.filter(Boolean)
    },

    create(payload) {
      return client.post('/media', withDefaultTimestamps(payload))
    },

    update(id, patch = {}) {
      return client.patch(
        `/media/${assertRequiredString(id, 'id')}`,
        withUpdatedAt(patch),
      )
    },

    async upsert(payload) {
      const mediaId = assertRequiredString(payload?.id, 'id')
      const existing = await this.getById(mediaId)

      if (existing) {
        return this.update(mediaId, payload)
      }

      return this.create(payload)
    },
  }
}

export function createJsonServerResources(client = jsonServerClient) {
  return {
    users: createUsersGateway(client),
    authCredentials: createJsonServerCredentialsStore(client),
    catalogItems: createCatalogItemsGateway(client),
    ratings: createRatingsGateway(client),
    reviews: createReviewsGateway(client),
    media: createMediaGateway(client),
  }
}

export const jsonServerResources = createJsonServerResources()
