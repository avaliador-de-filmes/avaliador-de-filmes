export const USER_STATUS = Object.freeze({
  active: 'active',
  disabled: 'disabled',
})

export const USER_STATUS_VALUES = Object.freeze(Object.values(USER_STATUS))

function normalizeStatusValue(value) {
  if (typeof value !== 'string') {
    return ''
  }

  return value.trim().toLowerCase()
}

export function isValidUserStatus(value) {
  return USER_STATUS_VALUES.includes(normalizeStatusValue(value))
}

export function assertUserStatus(value, fieldName = 'status') {
  const normalized = normalizeStatusValue(value)

  if (!isValidUserStatus(normalized)) {
    throw new TypeError(
      `${fieldName} deve ser um dos valores: ${USER_STATUS_VALUES.join(', ')}.`,
    )
  }

  return normalized
}

export function isActiveUser(user) {
  return normalizeStatusValue(user?.status) === USER_STATUS.active
}

export function isDisabledUser(user) {
  return normalizeStatusValue(user?.status) === USER_STATUS.disabled
}

export function canAuthenticateUser(user) {
  return isActiveUser(user)
}

