import { describe, expect, it } from 'vitest'
import { USER_ROLE } from '../../src/entities/user/model/user-role'
import {
  ACTOR_KIND,
  assertCanDeactivateUser,
  canDeactivateUser,
  canReadAdminUsers,
  canReadUser,
  canUpdateManagedUser,
  canUpdateOwnProfile,
  getAdminProjectionFields,
  getManagedProfileFields,
  getOwnProfileFields,
  getSelfProjectionFields,
  matchesUserSearch,
  normalizeUserSearchTerm,
  projectUserForAdmin,
  projectUserForSelf,
  resolveActor,
  sanitizeManagedUserPatch,
  sanitizeOwnProfilePatch,
} from '../../src/entities/user/model/user-permissions'

describe('user permissions foundation', () => {
  it('resolves visitor, user and operator actors', () => {
    expect(resolveActor()).toMatchObject({
      kind: ACTOR_KIND.visitor,
      isAuthenticated: false,
    })

    expect(
      resolveActor({
        session: {
          isAuthenticated: true,
          userId: 'u_1',
          user: { role: USER_ROLE.user },
        },
      }),
    ).toMatchObject({
      kind: ACTOR_KIND.user,
      userId: 'u_1',
    })

    expect(
      resolveActor({
        session: {
          isAuthenticated: true,
          userId: 'u_op_1',
          user: { role: USER_ROLE.operator },
        },
      }),
    ).toMatchObject({
      kind: ACTOR_KIND.operator,
      userId: 'u_op_1',
    })
  })

  it('allows admin list only for operator actors', () => {
    expect(canReadAdminUsers({ isAuthenticated: false })).toBe(false)
    expect(
      canReadAdminUsers({
        isAuthenticated: true,
        role: USER_ROLE.user,
        userId: 'u_1',
      }),
    ).toBe(false)
    expect(
      canReadAdminUsers({
        isAuthenticated: true,
        role: USER_ROLE.operator,
        userId: 'u_op_1',
      }),
    ).toBe(true)
  })

  it('enforces own-profile and managed-user access boundaries', () => {
    const userActor = {
      isAuthenticated: true,
      role: USER_ROLE.user,
      userId: 'u_1',
    }
    const operatorActor = {
      isAuthenticated: true,
      role: USER_ROLE.operator,
      userId: 'u_op_1',
    }

    expect(canReadUser({ actor: userActor, targetUserId: 'u_1' })).toBe(true)
    expect(canReadUser({ actor: userActor, targetUserId: 'u_2' })).toBe(false)
    expect(canReadUser({ actor: operatorActor, targetUserId: 'u_2' })).toBe(true)

    expect(canUpdateOwnProfile({ actor: userActor, targetUserId: 'u_1' })).toBe(
      true,
    )
    expect(canUpdateOwnProfile({ actor: userActor, targetUserId: 'u_2' })).toBe(
      false,
    )
    expect(canUpdateManagedUser({ actor: userActor })).toBe(false)
    expect(canUpdateManagedUser({ actor: operatorActor })).toBe(true)
  })

  it('exposes and enforces actor field whitelists', () => {
    expect(getOwnProfileFields()).toEqual(['displayName', 'avatarUrl', 'bio'])
    expect(getManagedProfileFields()).toEqual([
      'username',
      'displayName',
      'email',
      'avatarUrl',
      'bio',
    ])

    expect(
      sanitizeOwnProfilePatch({
        displayName: 'Novo nome',
        avatarUrl: 'https://example.com/avatar.png',
        bio: 'Nova bio',
        email: 'nao-pode@example.com',
        role: 'operator',
      }),
    ).toEqual({
      displayName: 'Novo nome',
      avatarUrl: 'https://example.com/avatar.png',
      bio: 'Nova bio',
    })

    expect(
      sanitizeManagedUserPatch({
        username: 'cinefilo',
        email: 'cinefilo@example.com',
        status: 'disabled',
        role: 'operator',
        updatedAt: '2026-11-21T12:00:00.000Z',
      }),
    ).toEqual({
      username: 'cinefilo',
      email: 'cinefilo@example.com',
    })
  })

  it('blocks self and last-operator deactivation attempts', () => {
    const actor = {
      isAuthenticated: true,
      role: USER_ROLE.operator,
      userId: 'u_op_1',
    }

    expect(
      canDeactivateUser({
        actor,
        targetUserId: 'u_op_1',
        targetRole: USER_ROLE.operator,
        activeOperatorIds: ['u_op_1', 'u_op_2'],
      }),
    ).toEqual({
      allowed: false,
      reason: 'SELF_DEACTIVATION_FORBIDDEN',
    })

    expect(
      canDeactivateUser({
        actor: { ...actor, userId: 'u_op_2' },
        targetUserId: 'u_op_1',
        targetRole: USER_ROLE.operator,
        activeOperatorIds: ['u_op_1'],
      }),
    ).toEqual({
      allowed: false,
      reason: 'LAST_OPERATOR_FORBIDDEN',
    })

    expect(
      canDeactivateUser({
        actor: { ...actor, userId: 'u_op_2' },
        targetUserId: 'u_1',
        targetRole: USER_ROLE.user,
        activeOperatorIds: ['u_op_1', 'u_op_2'],
      }),
    ).toEqual({
      allowed: true,
      reason: null,
    })
  })

  it('throws a typed permission error when assertCanDeactivateUser fails', () => {
    expect(() =>
      assertCanDeactivateUser({
        actor: {
          isAuthenticated: true,
          role: USER_ROLE.user,
          userId: 'u_1',
        },
        targetUserId: 'u_2',
        targetRole: USER_ROLE.user,
      }),
    ).toThrow(/Somente operadores/)
  })

  it('projects admin and self profile fields without exposing sensitive data', () => {
    const user = {
      id: 'u_1',
      username: 'cinefilo',
      displayName: 'Cinéfilo',
      email: 'cinefilo@example.com',
      avatarUrl: 'https://example.com/avatar.png',
      bio: 'Bio',
      status: 'active',
      role: 'user',
      createdAt: '2026-11-21T12:00:00.000Z',
      updatedAt: '2026-11-21T12:00:00.000Z',
      credentialDigest: 'sim:abc',
    }

    expect(getAdminProjectionFields()).toEqual([
      'id',
      'username',
      'displayName',
      'email',
      'status',
      'role',
      'createdAt',
      'updatedAt',
    ])
    expect(getSelfProjectionFields()).toEqual([
      'id',
      'username',
      'displayName',
      'email',
      'avatarUrl',
      'bio',
    ])

    expect(projectUserForAdmin(user)).toEqual({
      id: 'u_1',
      username: 'cinefilo',
      displayName: 'Cinéfilo',
      email: 'cinefilo@example.com',
      status: 'active',
      role: 'user',
      createdAt: '2026-11-21T12:00:00.000Z',
      updatedAt: '2026-11-21T12:00:00.000Z',
    })

    expect(projectUserForSelf(user)).toEqual({
      id: 'u_1',
      username: 'cinefilo',
      displayName: 'Cinéfilo',
      email: 'cinefilo@example.com',
      avatarUrl: 'https://example.com/avatar.png',
      bio: 'Bio',
    })
  })

  it('supports canonicalized partial search matching on displayName, username and email', () => {
    const user = {
      displayName: 'Operador da Plataforma',
      username: 'operador',
      email: 'operador@example.com',
    }

    expect(normalizeUserSearchTerm('  OPeRa  ')).toBe('opera')
    expect(matchesUserSearch(user, '  DOR DA  ')).toBe(true)
    expect(matchesUserSearch(user, 'OPERADOR@EXAMPLE.COM')).toBe(true)
    expect(matchesUserSearch(user, 'nao-encontrado')).toBe(false)
    expect(matchesUserSearch(user, '   ')).toBe(true)
  })
})

