import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from '../../src/app'
import { jsonServerResources } from '../../src/shared/api/json-server/resources'
import { omdbClient } from '../../src/shared/api/omdb/client'

describe('App shell integration smoke', () => {
  it('boots providers and renders the social home route', async () => {
    render(<App />)

    expect(
      await screen.findByRole('heading', {
        name: /o que todo mundo está assistindo agora/i,
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('navigation', { name: /navegação principal/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /abrir busca rápida/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: /resenhas da comunidade/i }),
    ).toBeInTheDocument()
  })

  it('abre a busca rápida e o registro rápido pelo shell', async () => {
    const user = userEvent.setup()
    render(<App />)

    await screen.findByRole('heading', {
      name: /o que todo mundo está assistindo agora/i,
    })

    await user.click(
      screen.getByRole('button', { name: /abrir busca rápida/i }),
    )
    expect(
      screen.getByRole('dialog', { name: /busca rápida/i }),
    ).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(
      screen.queryByRole('dialog', { name: /busca rápida/i }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Log' }))
    expect(
      await screen.findByRole('dialog', {
        name: /registrar o que você assistiu/i,
      }),
    ).toBeInTheDocument()
  })

  it('boots shared API adapters used by the app shell', () => {
    expect(typeof omdbClient.searchMedia).toBe('function')
    expect(typeof omdbClient.getMediaDetails).toBe('function')

    expect(typeof jsonServerResources.catalogItems.listByUser).toBe('function')
    expect(typeof jsonServerResources.ratings.listByMedia).toBe('function')
    expect(typeof jsonServerResources.reviews.listByMedia).toBe('function')
    expect(typeof jsonServerResources.media.getById).toBe('function')
  })
})
