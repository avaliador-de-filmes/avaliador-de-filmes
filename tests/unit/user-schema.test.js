import { describe, expect, it } from 'vitest'
import {
  USER_CONSTRAINTS,
  assertUserSchema,
  validateUniqueUserIdentities,
  validateUniqueUsernames,
  validateUserSchema,
} from '../../src/entities/user/model/user.schema'

const ISO = '2026-11-21T12:00:00.000Z'

function fields(result) {
  return result.errors.map((error) => error.field)
}

describe('user.schema foundational validation', () => {
  const validUser = {
    id: 'u_1',
    username: 'cinefilo',
    displayName: 'Cinéfilo',
    email: 'cinefilo@example.com',
    avatarUrl: null,
    bio: 'Apaixonado por cinema.',
    status: 'active',
    role: 'user',
    createdAt: ISO,
    updatedAt: ISO,
  }

  it('normalizes username/email and trims textual fields', () => {
    const result = validateUserSchema({
      ...validUser,
      username: ' CineFilo ',
      email: ' CINEFILO@example.com ',
      displayName: '  Cinéfilo  ',
      bio: '  Texto  ',
    })

    expect(result.valid).toBe(true)
    expect(result.value).toMatchObject({
      username: 'cinefilo',
      email: 'cinefilo@example.com',
      displayName: 'Cinéfilo',
      bio: 'Texto',
      status: 'active',
      role: 'user',
    })
  })

  it('requires all constrained fields and rejects partial user payloads', () => {
    const partial = validateUserSchema({
      id: 'u_partial',
      username: 'parcial',
      displayName: 'Parcial',
    })

    expect(partial.valid).toBe(false)
    expect(fields(partial)).toEqual(
      expect.arrayContaining([
        'email',
        'status',
        'role',
        'createdAt',
        'updatedAt',
      ]),
    )
  })

  it('enforces username and displayName boundaries', () => {
    expect(
      validateUserSchema({
        ...validUser,
        username: 'a'.repeat(USER_CONSTRAINTS.usernameMin - 1),
      }).valid,
    ).toBe(false)
    expect(
      validateUserSchema({
        ...validUser,
        username: 'a'.repeat(USER_CONSTRAINTS.usernameMax + 1),
      }).valid,
    ).toBe(false)
    expect(
      validateUserSchema({
        ...validUser,
        displayName: 'a'.repeat(USER_CONSTRAINTS.displayNameMax + 1),
      }).valid,
    ).toBe(false)
  })

  it('enforces email format, optional avatar url and bio max length', () => {
    const invalid = validateUserSchema({
      ...validUser,
      email: 'email-invalido',
      avatarUrl: 'sem-url',
      bio: 'a'.repeat(USER_CONSTRAINTS.bioMax + 1),
    })

    expect(invalid.valid).toBe(false)
    expect(fields(invalid)).toEqual(
      expect.arrayContaining(['email', 'avatarUrl', 'bio']),
    )
  })

  it('enforces allowed status and role enums with ISO timestamps', () => {
    const invalid = validateUserSchema({
      ...validUser,
      status: 'pending',
      role: 'admin',
      createdAt: 'hoje',
      updatedAt: 'agora',
    })

    expect(invalid.valid).toBe(false)
    expect(fields(invalid)).toEqual(
      expect.arrayContaining(['status', 'role', 'createdAt', 'updatedAt']),
    )
  })

  it('assertUserSchema returns normalized value and throws on invalid payload', () => {
    expect(assertUserSchema(validUser)).toMatchObject({
      id: 'u_1',
      email: 'cinefilo@example.com',
    })

    expect(() => assertUserSchema({ id: 'x' })).toThrow(TypeError)
  })

  it('detects duplicated usernames and emails case-insensitively', () => {
    expect(
      validateUniqueUsernames([
        { username: 'Cinefilo' },
        { username: 'cinefilo' },
      ]),
    ).toEqual({
      valid: false,
      duplicatedUsernames: ['cinefilo'],
    })

    expect(
      validateUniqueUserIdentities([
        { username: 'A', email: 'a@example.com' },
        { username: 'a', email: 'A@example.com' },
      ]),
    ).toEqual({
      valid: false,
      duplicatedUsernames: ['a'],
      duplicatedEmails: ['a@example.com'],
    })
  })
})

