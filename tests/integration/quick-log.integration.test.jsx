import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import QuickLogModal from '../../src/features/quick-log/ui/quick-log-modal'

const STORAGE_KEY = 'avaliador.quick-log.entries'

afterEach(() => {
  window.localStorage.clear()
})

describe('Quick log modal', () => {
  it('salva um registro com nota, data e resenha', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onSaved = vi.fn()

    render(<QuickLogModal onClose={onClose} onSaved={onSaved} />)

    expect(
      screen.getByRole('dialog', { name: /registrar o que você assistiu/i }),
    ).toBeInTheDocument()

    await user.selectOptions(
      screen.getByLabelText(/mídia/i),
      'tt0903747',
    )
    await user.click(screen.getByRole('button', { name: 'Nota 5' }))
    await user.type(
      screen.getByLabelText(/resenha \(opcional\)/i),
      'Final perfeito.',
    )
    await user.click(
      screen.getByRole('button', { name: /salvar registro/i }),
    )

    expect(onSaved).toHaveBeenCalledWith(
      'Breaking Bad registrado no seu histórico.',
    )
    expect(onClose).toHaveBeenCalled()

    const entries = JSON.parse(window.localStorage.getItem(STORAGE_KEY))

    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({
      mediaId: 'tt0903747',
      title: 'Breaking Bad',
      rating: 5,
      review: 'Final perfeito.',
    })
  })

  it('fecha ao pressionar Escape sem salvar', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    render(<QuickLogModal onClose={onClose} />)
    await user.keyboard('{Escape}')

    expect(onClose).toHaveBeenCalled()
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
  })
})
