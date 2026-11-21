import { describe, expect, it, vi } from 'vitest'
import { updateManagedUser } from '../../src/features/manage-users/model/manage-users'

describe('updateManagedUser', () => {
  const actor = { isAuthenticated: true, userId: 'op_1', role: 'operator' }
  it('aplica whitelist administrativa e versão esperada', async () => {
    const update = vi.fn(async () => ({ id: 'u_1', username: 'novo', updatedAt: 'v2' }))
    const result = await updateManagedUser({
      actor,
      userId: 'u_1',
      patch: { username: 'novo', email: 'novo@example.com' },
      expectedUpdatedAt: 'v1',
      resources: { users: { update } },
    })
    expect(update).toHaveBeenCalledWith(
      'u_1',
      { username: 'novo', email: 'novo@example.com' },
      { expectedUpdatedAt: 'v1' },
    )
    expect(result.updatedAt).toBe('v2')
  })

  it('não permite alterar status ou papel diretamente', async () => {
    await expect(
      updateManagedUser({
        actor,
        userId: 'u_1',
        patch: { status: 'disabled' },
        resources: { users: { update: vi.fn() } },
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
  })
})
