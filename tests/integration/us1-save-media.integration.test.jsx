import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import MediaSearch from '../../src/widgets/media-search/ui/media-search'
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
          const duplicate = state.catalogItems.find(
            (item) =>
              item.userId === payload.userId && item.mediaId === payload.mediaId,
          )

          if (duplicate) {
            return duplicate
          }

          const now = new Date().toISOString()
          const created = {
            id: `ci_${state.catalogItems.length + 1}`,
            ...payload,
            createdAt: now,
            updatedAt: now,
          }
          state.catalogItems.push(created)

          return created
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

function CatalogRoute({ resources, omdbClient }) {
  return (
    <main>
      <h1>Meu catálogo</h1>
      <MediaSearch omdbClient={omdbClient} />
      <CatalogList userId={USER_ID} resources={resources} />
    </main>
  )
}

describe('US1 — integração do fluxo buscar → salvar → listar', () => {
  it('permite buscar uma mídia, salvá-la e visualizá-la no catálogo pessoal', async () => {
    const user = userEvent.setup()
    const { resources, state } = createInMemoryResources()
    const omdbClient = {
      searchMedia: async () => ({
        items: [MEDIA],
        totalResults: 1,
      }),
    }

    render(
      <MemoryRouter initialEntries={['/catalog']}>
        <Routes>
          <Route
            path="/catalog"
            element={<CatalogRoute resources={resources} omdbClient={omdbClient} />}
          />
          <Route
            path="/media/:mediaId"
            element={<MediaDetailsHarness resources={resources} />}
          />
        </Routes>
      </MemoryRouter>,
    )

    await user.type(
      screen.getByRole('searchbox', { name: /título da mídia/i }),
      'Matrix',
    )
    await user.click(screen.getByRole('button', { name: 'Buscar' }))

    expect(
      await screen.findByRole('heading', { name: 'The Matrix' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: /ver detalhes/i }))

    expect(
      await screen.findByRole('button', { name: 'Salvar no catálogo' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Salvar no catálogo' }))

    expect(
      await screen.findByText('Mídia salva no catálogo com status Quero ver.', {
        selector: '.feedback--success',
      }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Ver meu catálogo' }))

    expect(
      await screen.findByRole('heading', { name: 'The Matrix' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Status atual: Quero ver')).toBeInTheDocument()

    await waitFor(() => {
      expect(state.catalogItems).toHaveLength(1)
    })
  })
})
