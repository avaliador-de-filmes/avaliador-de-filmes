import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'jest-axe'
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import SaveMediaControls from '../../src/features/save-media/ui/save-media-controls'
import CatalogList from '../../src/widgets/catalog-list/ui/catalog-list'

const USER_ID = 'u_1'
const MEDIA = {
  id: 'tt0133093',
  type: 'movie',
  title: 'The Matrix',
  year: '1999',
  posterUrl: 'https://example.com/matrix.jpg',
  plot: 'Um programador descobre a verdade sobre sua realidade.',
  genres: ['Action', 'Sci-Fi'],
  imdbRating: 8.7,
  updatedAt: '2026-11-18T12:00:00.000Z',
}

function createInMemoryResources() {
  const state = {
    media: [],
    catalogItems: [],
  }

  return {
    state,
    resources: {
      catalogItems: {
        async listByUser(userId) {
          return state.catalogItems.filter((item) => item.userId === userId)
        },
        async findByUserAndMedia({ userId, mediaId }) {
          return (
            state.catalogItems.find(
              (item) => item.userId === userId && item.mediaId === mediaId,
            ) ?? null
          )
        },
        async create(payload) {
          const now = new Date().toISOString()
          const item = {
            id: `ci_${state.catalogItems.length + 1}`,
            ...payload,
            createdAt: now,
            updatedAt: now,
          }
          state.catalogItems.push(item)
          return item
        },
        async updateStatus({ id, status }) {
          const item = state.catalogItems.find((entry) => entry.id === id)
          Object.assign(item, { status, updatedAt: new Date().toISOString() })
          return item
        },
        async remove(id) {
          const index = state.catalogItems.findIndex((entry) => entry.id === id)
          if (index >= 0) {
            state.catalogItems.splice(index, 1)
          }
        },
      },
      media: {
        async getById(id) {
          return state.media.find((entry) => entry.id === id) ?? null
        },
        async upsert(payload) {
          const existing = state.media.find((entry) => entry.id === payload.id)
          if (existing) {
            Object.assign(existing, payload)
            return existing
          }

          state.media.push({ ...payload })
          return payload
        },
        async listByIds(ids) {
          const set = new Set(ids)
          return state.media.filter((entry) => set.has(entry.id))
        },
      },
    },
  }
}

function MediaDetailsHarness({ resources }) {
  const { mediaId } = useParams()
  const media = mediaId === MEDIA.id ? MEDIA : null

  if (!media) {
    return <p role="alert">Mídia não encontrada.</p>
  }

  return (
    <main>
      <h1>{media.title}</h1>
      <SaveMediaControls
        userId={USER_ID}
        media={media}
        isAuthenticated
        resources={resources}
      />
    </main>
  )
}

function CatalogHarness({ resources }) {
  return (
    <main>
      <h1>Meu catálogo</h1>
      <CatalogList userId={USER_ID} resources={resources} />
    </main>
  )
}

describe('US1 — acessibilidade e teclado (salvar + status)', () => {
  it('permite salvar com Enter e alterar status com teclado', async () => {
    const user = userEvent.setup()
    const { state, resources } = createInMemoryResources()

    render(
      <MemoryRouter initialEntries={[`/media/${MEDIA.id}`]}>
        <Routes>
          <Route
            path="/media/:mediaId"
            element={<MediaDetailsHarness resources={resources} />}
          />
          <Route path="/catalog" element={<CatalogHarness resources={resources} />} />
        </Routes>
      </MemoryRouter>,
    )

    const saveButton = await screen.findByRole('button', { name: 'Salvar no catálogo' })
    saveButton.focus()
    expect(saveButton).toHaveFocus()

    await user.keyboard('{Enter}')

    expect(
      (
        await screen.findAllByText('Mídia salva no catálogo com status Quero ver.')
      ).length,
    ).toBeGreaterThan(0)
    expect(state.catalogItems).toHaveLength(1)

    const myCatalogLink = screen.getByRole('link', { name: 'Ver meu catálogo' })
    myCatalogLink.focus()
    expect(myCatalogLink).toHaveFocus()
    await user.keyboard('{Enter}')

    const select = await screen.findByLabelText('Status de The Matrix')
    select.focus()
    expect(select).toHaveFocus()

    await user.selectOptions(select, 'watching')

    expect(await screen.findByText('Status atual: Assistindo')).toBeInTheDocument()
  })

  it('não possui violações detectáveis na tela de catálogo após salvar', async () => {
    const { resources } = createInMemoryResources()

    const { container } = render(
      <MemoryRouter initialEntries={['/catalog']}>
        <Routes>
          <Route path="/catalog" element={<CatalogHarness resources={resources} />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      (await screen.findAllByRole('heading', { name: 'Meu catálogo' })).length,
    ).toBeGreaterThan(0)
    expect(await axe(container)).toHaveNoViolations()
  })
})
