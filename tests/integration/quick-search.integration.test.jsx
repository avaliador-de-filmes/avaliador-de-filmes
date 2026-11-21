import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import QuickSearch from '../../src/features/quick-search/ui/quick-search'

function renderSearch(onClose = vi.fn()) {
  render(
    <MemoryRouter>
      <QuickSearch onClose={onClose} />
    </MemoryRouter>,
  )

  return onClose
}

describe('Quick search', () => {
  it('filtra sugestões e fecha ao selecionar uma mídia', async () => {
    const user = userEvent.setup()
    const onClose = renderSearch()

    await user.type(
      screen.getByRole('searchbox', { name: /busca rápida/i }),
      'dune',
    )

    const result = await screen.findByRole('button', {
      name: /dune: part two/i,
    })
    expect(result).toBeInTheDocument()

    await user.click(result)

    expect(onClose).toHaveBeenCalled()
  })

  it('mostra estado vazio quando não encontra resultados', async () => {
    const user = userEvent.setup()
    renderSearch()

    await user.type(
      screen.getByRole('searchbox', { name: /busca rápida/i }),
      'filme que não existe',
    )

    expect(
      await screen.findByText(/nenhuma mídia encontrada/i),
    ).toBeInTheDocument()
  })
})
