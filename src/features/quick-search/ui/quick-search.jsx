import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getMediaTypeLabel } from '../../../entities/media/model/media-type-label'
import PosterArt from '../../../entities/media/ui/poster-art'
import { getMediaPath } from '../../../app/routes/paths'
import { omdbClient } from '../../../shared/api/omdb/client'
import { DEMO_MEDIA } from '../../../shared/data/demo-content'
import { useOmdbMedia } from '../../../shared/lib/use-omdb-media'
import Icon from '../../../shared/ui/icons'

const SUGGESTION_IDS = DEMO_MEDIA.map((media) => media.id)
const SEARCH_DEBOUNCE_MS = 320

function normalizeSearchText(value) {
  return String(value ?? '').toLocaleLowerCase('pt-BR')
}

function matchesQuery(media, normalizedQuery) {
  const haystack = [
    media.title,
    media.year,
    getMediaTypeLabel(media.type),
    media.genre,
    ...(media.genres ?? []),
  ]
    .filter(Boolean)
    .join(' ')

  return normalizeSearchText(haystack).includes(normalizedQuery)
}

function toSearchResult(item) {
  const score =
    typeof item.imdbRating === 'number' ? item.imdbRating / 2 : null

  return {
    ...item,
    score,
    genre: item.genres?.[0] ?? null,
  }
}

export default function QuickSearch({ onClose }) {
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const [query, setQuery] = useState('')
  const [searchState, setSearchState] = useState({
    query: '',
    status: 'idle',
    items: [],
  })
  const { mediaList: suggestionMedia } = useOmdbMedia(SUGGESTION_IDS)

  const normalizedQuery = normalizeSearchText(query.trim())

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  useEffect(() => {
    if (!normalizedQuery) {
      return undefined
    }

    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => {
      setSearchState({ query: normalizedQuery, status: 'loading', items: [] })

      omdbClient
        .searchMedia({ query: normalizedQuery, signal: controller.signal })
        .then((result) => {
          if (controller.signal.aborted) {
            return
          }

          setSearchState({
            query: normalizedQuery,
            status: 'success',
            items: result.items.map(toSearchResult),
          })
        })
        .catch(() => {
          if (controller.signal.aborted) {
            return
          }

          setSearchState({ query: normalizedQuery, status: 'error', items: [] })
        })
    }, SEARCH_DEBOUNCE_MS)

    return () => {
      window.clearTimeout(timeoutId)
      controller.abort()
    }
  }, [normalizedQuery])

  const localResults = useMemo(() => {
    if (!normalizedQuery) {
      return suggestionMedia
    }

    return suggestionMedia.filter((media) =>
      matchesQuery(media, normalizedQuery),
    )
  }, [normalizedQuery, suggestionMedia])

  const remoteState =
    normalizedQuery && searchState.query === normalizedQuery
      ? searchState
      : null
  const isSearching =
    Boolean(normalizedQuery) &&
    (!remoteState || remoteState.status === 'loading')

  const results = !normalizedQuery
    ? suggestionMedia.slice(0, 6)
    : remoteState?.status === 'success'
      ? remoteState.items
      : localResults

  const hint = !normalizedQuery
    ? 'Sugestões em alta na comunidade'
    : isSearching
      ? 'Buscando na OMDb...'
      : remoteState?.status === 'error'
        ? 'Busca online indisponível. Mostrando resultados locais.'
        : `${results.length} resultado(s) encontrado(s)`

  function handleSelect(media) {
    navigate(getMediaPath(media.id))
    onClose()
  }

  return (
    <div className="modal-shell" role="presentation" onMouseDown={onClose}>
      <section
        className="quick-search"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-search-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="quick-search__header">
          <Icon name="search" size={22} />
          <h2 id="quick-search-title" className="sr-only">
            Busca rápida
          </h2>
          <input
            ref={inputRef}
            type="search"
            className="quick-search__input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Busque filmes, séries, anos..."
            aria-label="Busca rápida"
          />
          <kbd className="quick-search__kbd">Esc</kbd>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Fechar busca"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <p className="quick-search__hint" aria-live="polite">
          {hint}
        </p>

        {results.length > 0 ? (
          <ul className="quick-search__results">
            {results.map((media) => (
              <li key={media.id}>
                <button
                  type="button"
                  className="quick-result"
                  onClick={() => handleSelect(media)}
                >
                  <PosterArt
                    className="poster-art--tiny"
                    src={media.posterUrl}
                    title={media.title}
                    year={media.year}
                    accent={media.accent}
                  />
                  <span className="quick-result__body">
                    <strong>{media.title}</strong>
                    <span>
                      {media.year} · {getMediaTypeLabel(media.type)}
                      {media.genre ? ` · ${media.genre}` : ''}
                    </span>
                  </span>
                  {Number.isFinite(media.score) && (
                    <span className="quick-result__score">
                      <Icon name="star" size={14} filled />
                      {media.score.toFixed(1)}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        ) : isSearching ? (
          <p className="quick-search__empty" role="status">
            Buscando na OMDb...
          </p>
        ) : (
          <p className="quick-search__empty">
            Nenhuma mídia encontrada. Tente outro título ou gênero.
          </p>
        )}

        <footer className="quick-search__footer">
          <span>
            <kbd>Enter</kbd> abrir
          </span>
          <span>
            <kbd>Esc</kbd> fechar
          </span>
        </footer>
      </section>
    </div>
  )
}
