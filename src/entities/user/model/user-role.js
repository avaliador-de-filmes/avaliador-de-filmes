export const USER_ROLE = Object.freeze({
  user: 'user',
  operator: 'operator',
})

export const USER_ROLE_VALUES = Object.freeze(Object.values(USER_ROLE))

function normalizeRoleValue(value) {
  if (typeof value !== 'string') {
    return ''
  }

  return value.trim().toLowerCase()
}

export function isValidUserRole(value) {
  return USER_ROLE_VALUES.includes(normalizeRoleValue(value))
}

export function assertUserRole(value, fieldName = 'role') {
  const normalized = normalizeRoleValue(value)

  if (!isValidUserRole(normalized)) {
    throw new TypeError(
      `${fieldName} deve ser um dos valores: ${USER_ROLE_VALUES.join(', ')}.`,
    )
  }

  return normalized
}

export function isOperatorRole(value) {
  return normalizeRoleValue(value) === USER_ROLE.operator
}

export function isUserRole(value) {
  return normalizeRoleValue(value) === USER_ROLE.user
}

