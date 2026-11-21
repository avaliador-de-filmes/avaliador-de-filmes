import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMediaTypeLabel } from '../../../entities/media/model/media-type-label'
import PosterArt from '../../../entities/media/ui/poster-art'
import MediaSearch from '../../../widgets/media-search/ui/media-search'
import { getMediaPath } from '../../../app/routes/paths'
import { DEMO_MEDIA } from '../../../shared/data/demo-content'
import { useOmdbMedia } from '../../../shared/lib/use-omdb-media'
import MediaSourceNotice from '../../../shared/ui/media-source-notice'
import Icon from '../../../shared/ui/icons'

const EXPLORE_MEDIA_IDS = DEMO_MEDIA.map((media) => media.id)

function getMediaGenres(media) {
  if (Array.isArray(media.genres) && media.genres.length > 0) {
    return media.genres
  }

  return media.genre ? [media.genre] : []
}

export default function ExplorePage() {
  const [activeGenre, setActiveGenre] = useState('Todos')
  const { mediaList, isLoading, hasFallback, reload } =
    useOmdbMedia(EXPLORE_MEDIA_IDS)

  const genres = useMemo(() => {
    const values = new Set()

    mediaList.forEach((media) => {
      getMediaGenres(media).forEach((genre) => values.add(genre))
    })

    return ['Todos', ...values]
  }, [mediaList])

  const filteredMedia = useMemo(
    () =>
      activeGenre === 'Todos'
        ? mediaList
        : mediaList.filter((media) =>
            getMediaGenres(media).includes(activeGenre),
          ),
    [activeGenre, mediaList],
  )

  return (
    <main className="page-shell explore-page">
      <header className="page-hero">
        <div>
          <p className="eyebrow">Descobrir</p>
          <h1>Encontre sua próxima maratona.</h1>
          <p>
            Busque na OMDb, navegue por gêneros e salve o que chamou sua
            atenção.
          </p>
        </div>
        <span className="page-hero__badge">
          <Icon name="compass" size={18} />
          Curadoria da comunidade
        </span>
      </header>

      <MediaSourceNotice
        isLoading={isLoading}
        hasFallback={hasFallback}
        onRetry={reload}
      />

      <MediaSearch />

      <section className="content-section" aria-labelledby="discover-title">
        <header className="section-heading">
          <div>
            <p className="eyebrow">Para começar</p>
            <h2 id="discover-title">Descubra por gênero</h2>
          </div>
        </header>

        <div className="filter-row" role="group" aria-label="Filtrar por gênero">
          {genres.map((genre) => (
            <button
              key={genre}
              type="button"
              className={`filter-chip${activeGenre === genre ? ' is-active' : ''}`}
              aria-pressed={activeGenre === genre}
              onClick={() => setActiveGenre(genre)}
            >
              {genre}
            </button>
          ))}
        </div>

        <ul className="poster-grid">
          {filteredMedia.map((media) => (
            <li key={media.id} className="poster-grid__item">
              <Link to={getMediaPath(media.id)} className="poster-grid__link">
                <PosterArt
                  src={media.posterUrl}
                  title={media.title}
                  year={media.year}
                  accent={media.accent}
                />
                <span className="poster-grid__meta">
                  <strong>{media.title}</strong>
                  <span>
                    {media.year} · {getMediaTypeLabel(media.type)}
                  </span>
                </span>
                <span className="score-pill score-pill--static">
                  <Icon name="star" size={13} filled />
                  {(media.score ?? 0).toFixed(1)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
