import { describe, it, expect, vi } from 'vitest'
import { updateOwnProfile, UpdateOwnProfileError } from '../../src/features/update-own-profile/model/update-own-profile'

describe('updateOwnProfile', () => {
  const actor = { isAuthenticated: true, userId: 'u_1', role: 'user' }
  it('envia somente os campos permitidos do proprietário', async () => {
    const update = vi.fn(async (id, patch) => ({ id, ...patch, updatedAt: 'new' }))
    const result = await updateOwnProfile({
      actor,
      patch: { displayName: ' Novo Nome ', avatarUrl: '', bio: ' Bio ' },
      resources: { users: { update } },
    })
    expect(update).toHaveBeenCalledWith('u_1', {
      displayName: 'Novo Nome',
      avatarUrl: null,
      bio: 'Bio',
    })
    expect(result.displayName).toBe('Novo Nome')
  })

  it('rejeita campos protegidos sem chamar o gateway', async () => {
    const update = vi.fn()
    await expect(
      updateOwnProfile({
        actor,
        patch: { email: 'other@example.com' },
        resources: { users: { update } },
      }),
    ).rejects.toBeInstanceOf(UpdateOwnProfileError)
    expect(update).not.toHaveBeenCalled()
  })

  it('preserva falha recuperável como erro retryable', async () => {
    await expect(
      updateOwnProfile({
        actor,
        patch: { displayName: 'Nome' },
        resources: {
          users: {
            update: vi.fn(async () => {
              throw { code: 'NETWORK_ERROR', retryable: true }
            }),
          },
        },
      }),
    ).rejects.toMatchObject({ code: 'SERVER_ERROR', retryable: true })
  })
})

