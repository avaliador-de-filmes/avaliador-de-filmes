import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import DeactivateUserDialog from '../../src/features/deactivate-user/ui/deactivate-user-dialog'

describe('US5 — confirmação de desativação', () => {
  it('permite cancelar e confirmar uma desativação', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()
    const onDeactivated = vi.fn()
    const resources = {
      users: {
        getById: vi.fn(async () => ({ id: 'u_1', role: 'user', status: 'active', updatedAt: 'v1' })),
        listActiveOperatorIds: vi.fn(async () => ['op_1', 'op_2']),
        deactivate: vi.fn(async () => ({ id: 'u_1', status: 'disabled', updatedAt: 'v2' })),
      },
    }
    const props = {
      open: true,
      user: { id: 'u_1', displayName: 'Cinéfilo', status: 'active', updatedAt: 'v1' },
      actor: { isAuthenticated: true, userId: 'op_1', role: 'operator' },
    resources,
    credentialsStore: { invalidateCredential: vi.fn() },
    onCancel,
      onDeactivated,
    }
    const view = render(<DeactivateUserDialog {...props} />)
    await user.click(screen.getByRole('button', { name: /cancelar/i }))
    expect(onCancel).toHaveBeenCalled()
    expect(resources.users.deactivate).not.toHaveBeenCalled()

    view.rerender(<DeactivateUserDialog {...props} />)
    await user.click(screen.getByRole('button', { name: /confirmar desativação/i }))
    expect(onDeactivated).toHaveBeenCalledWith(expect.objectContaining({ status: 'disabled' }))
  })
})

