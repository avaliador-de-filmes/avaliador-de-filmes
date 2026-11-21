import { assertUserRole, USER_ROLE_VALUES } from './user-role'
import { assertUserStatus, USER_STATUS_VALUES } from './user-status'

export const USER_CONSTRAINTS = Object.freeze({
  usernameMin: 3,
  usernameMax: 30,
  displayNameMin: 1,
  displayNameMax: 60,
  bioMax: 280,
})

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isIsoDateString(value) {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value))
}

function isValidUrl(value) {
  if (typeof value !== 'string') {
    return false
  }

  try {
    // eslint-disable-next-line no-new
    new URL(value)
    return true
  } catch {
    return false
  }
}

function addError(errors, field, message) {
  errors.push({ field, message })
}

function normalizeRequiredString(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function normalizeOptionalString(value) {
  if (value === null || value === undefined) {
    return null
  }

  if (typeof value !== 'string') {
    return ''
  }

  return value.trim()
}

export function normalizeIdentityValue(value) {
  return normalizeRequiredString(value).toLowerCase()
}

export function validateUserSchema(payload) {
  const errors = []
  const id = normalizeRequiredString(payload?.id)
  const username = normalizeIdentityValue(payload?.username)
  const displayName = normalizeRequiredString(payload?.displayName)
  const email = normalizeIdentityValue(payload?.email)
  const avatarRaw = payload?.avatarUrl ?? null
  const bioRaw = normalizeOptionalString(payload?.bio)
  const statusRaw = payload?.status
  const roleRaw = payload?.role
  const createdAt = payload?.createdAt
  const updatedAt = payload?.updatedAt

  if (!id) {
    addError(errors, 'id', 'User.id é obrigatório e deve ser string não vazia.')
  }

  if (
    !username ||
    username.length < USER_CONSTRAINTS.usernameMin ||
    username.length > USER_CONSTRAINTS.usernameMax
  ) {
    addError(
      errors,
      'username',
      `User.username deve ter entre ${USER_CONSTRAINTS.usernameMin} e ${USER_CONSTRAINTS.usernameMax} caracteres.`,
    )
  }

  if (
    !displayName ||
    displayName.length < USER_CONSTRAINTS.displayNameMin ||
    displayName.length > USER_CONSTRAINTS.displayNameMax
  ) {
    addError(
      errors,
      'displayName',
      `User.displayName deve ter entre ${USER_CONSTRAINTS.displayNameMin} e ${USER_CONSTRAINTS.displayNameMax} caracteres.`,
    )
  }

  if (!email || !EMAIL_PATTERN.test(email)) {
    addError(errors, 'email', 'User.email deve ter formato válido.')
  }

  if (avatarRaw !== null && !isValidUrl(avatarRaw)) {
    addError(errors, 'avatarUrl', 'User.avatarUrl deve ser uma URL válida ou null.')
  }

  if (bioRaw !== null) {
    if (bioRaw.length > USER_CONSTRAINTS.bioMax) {
      addError(
        errors,
        'bio',
        `User.bio deve ter no máximo ${USER_CONSTRAINTS.bioMax} caracteres.`,
      )
    }
  }

  let status = null
  try {
    status = assertUserStatus(statusRaw)
  } catch {
    addError(
      errors,
      'status',
      `User.status deve ser um dos valores: ${USER_STATUS_VALUES.join(', ')}.`,
    )
  }

  let role = null
  try {
    role = assertUserRole(roleRaw)
  } catch {
    addError(
      errors,
      'role',
      `User.role deve ser um dos valores: ${USER_ROLE_VALUES.join(', ')}.`,
    )
  }

  if (!isIsoDateString(createdAt)) {
    addError(errors, 'createdAt', 'User.createdAt deve estar em formato ISO-8601.')
  }

  if (!isIsoDateString(updatedAt)) {
    addError(errors, 'updatedAt', 'User.updatedAt deve estar em formato ISO-8601.')
  }

  const value = errors.length
    ? null
    : {
        id,
        username,
        displayName,
        email,
        avatarUrl: avatarRaw === null ? null : String(avatarRaw),
        bio: bioRaw === null || bioRaw === '' ? null : bioRaw,
        status,
        role,
        createdAt,
        updatedAt,
      }

  return {
    valid: errors.length === 0,
    errors,
    value,
  }
}

export function assertUserSchema(payload) {
  const result = validateUserSchema(payload)

  if (!result.valid) {
    throw new TypeError(result.errors[0]?.message ?? 'User inválido.')
  }

  return result.value
}

export function validateUniqueUsernames(users = []) {
  const seen = new Set()
  const duplicated = new Set()

  for (const user of users) {
    const username = normalizeIdentityValue(user?.username)
    if (!username) {
      continue
    }

    if (seen.has(username)) {
      duplicated.add(username)
      continue
    }

    seen.add(username)
  }

  return {
    valid: duplicated.size === 0,
    duplicatedUsernames: Array.from(duplicated),
  }
}

export function validateUniqueUserIdentities(users = []) {
  const usernames = new Set()
  const emails = new Set()
  const duplicatedUsernames = new Set()
  const duplicatedEmails = new Set()

  for (const user of users) {
    const username = normalizeIdentityValue(user?.username)
    const email = normalizeIdentityValue(user?.email)

    if (username) {
      if (usernames.has(username)) {
        duplicatedUsernames.add(username)
      } else {
        usernames.add(username)
      }
    }

    if (email) {
      if (emails.has(email)) {
        duplicatedEmails.add(email)
      } else {
        emails.add(email)
      }
    }
  }

  return {
    valid: duplicatedUsernames.size === 0 && duplicatedEmails.size === 0,
    duplicatedUsernames: Array.from(duplicatedUsernames),
    duplicatedEmails: Array.from(duplicatedEmails),
  }
}
