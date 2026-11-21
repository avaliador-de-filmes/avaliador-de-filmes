import { describe, it, expect, vi } from 'vitest'
import { deactivateUser } from '../../src/features/deactivate-user/model/deactivate-user'

describe('deactivateUser', () => {
  const actor = { isAuthenticated: true, userId: 'u_op', role: 'operator' }
  function createResources(target = {}) {
    return {
      users: {
        getById: vi.fn(async () => ({
          id: 'u_1',
          role: 'user',
          status: 'active',
          updatedAt: 'v1',
          ...target,
        })),
        listActiveOperatorIds: vi.fn(async () => ['u_op', 'u_op_2']),
        deactivate: vi.fn(async () => ({ id: 'u_1', status: 'disabled', updatedAt: 'v2' })),
      },
    }
  }

  it('exige confirmação explícita', async () => {
    await expect(deactivateUser({ actor, targetUserId: 'u_1' })).rejects.toMatchObject({
      code: 'CONFIRMATION_REQUIRED',
    })
  })

  it('bloqueia auto-desativação e último operador', async () => {
    await expect(
      deactivateUser({
        actor,
        targetUserId: 'u_op',
        resources: createResources({ id: 'u_op', role: 'operator' }),
        confirmed: true,
      }),
    ).rejects.toMatchObject({ code: 'SELF_DEACTIVATION_FORBIDDEN' })
  })

  it('desativa, invalida credencial e preserva o gateway como dono da versão', async () => {
    const resources = createResources()
    const credentialsStore = { invalidateCredential: vi.fn() }
    const sessionGateway = { getStoredUserId: vi.fn(() => 'another'), setVisitorMode: vi.fn() }
    const result = await deactivateUser({
      actor,
      targetUserId: 'u_1',
      resources,
      credentialsStore,
      sessionGateway,
      confirmed: true,
    })
    expect(result.status).toBe('disabled')
    expect(resources.users.deactivate).toHaveBeenCalledWith('u_1', { expectedUpdatedAt: 'v1' })
    expect(credentialsStore.invalidateCredential).toHaveBeenCalledWith('u_1')
  })
})

