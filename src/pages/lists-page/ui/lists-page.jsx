import { useState } from 'react'
import { Link } from 'react-router-dom'
import PosterArt from '../../../entities/media/ui/poster-art'
import { getMediaPath, routePaths } from '../../../app/routes/paths'
import { POPULAR_LISTS, getDemoMedia } from '../../../shared/data/demo-content'
import { useOmdbMedia } from '../../../shared/lib/use-omdb-media'
import MediaSourceNotice from '../../../shared/ui/media-source-notice'
import Icon from '../../../shared/ui/icons'

const LIST_MEDIA_IDS = [
  ...new Set(POPULAR_LISTS.flatMap((list) => list.posters)),
]

export default function ListsPage() {
  const [feedback, setFeedback] = useState('')
  const { mediaById, isLoading, hasFallback, reload } =
    useOmdbMedia(LIST_MEDIA_IDS)

  return (
    <main className="page-shell lists-page">
      <header className="page-hero">
        <div>
          <p className="eyebrow">Coleções</p>
          <h1>Listas que contam histórias.</h1>
          <p>
            Organize favoritos, maratonas e descobertas em coleções que outras
            pessoas podem explorar.
          </p>
        </div>
        <button
          type="button"
          className="button"
          onClick={() => setFeedback('Rascunho de lista criado. Dê um nome para começar.')}
        >
          <Icon name="plus" size={17} />
          Criar lista
        </button>
      </header>

      {feedback && (
        <p className="feedback feedback--success" role="status">
          {feedback}
        </p>
      )}

      <MediaSourceNotice
        isLoading={isLoading}
        hasFallback={hasFallback}
        onRetry={reload}
      />

      <section className="content-section" aria-labelledby="popular-lists-title">
        <header className="section-heading">
          <div>
            <p className="eyebrow">Populares</p>
            <h2 id="popular-lists-title">Listas da comunidade</h2>
          </div>
          <Link className="text-link" to={routePaths.explore}>
            Explorar obras <Icon name="chevronRight" size={15} />
          </Link>
        </header>

        <ul className="list-grid">
          {POPULAR_LISTS.map((list) => (
            <li key={list.id} className="list-card">
              <div className="list-card__stack" aria-hidden="true">
                {list.posters.map((mediaId, index) => {
                  const media =
                    mediaById[mediaId] ?? getDemoMedia(mediaId)

                  return media ? (
                    <PosterArt
                      key={`${list.id}-${mediaId}`}
                      className={`poster-art--stack poster-art--stack-${index + 1}`}
                      src={media.posterUrl}
                      title={media.title}
                      year={media.year}
                      accent={media.accent}
                    />
                  ) : null
                })}
              </div>
              <div className="list-card__body">
                <p className="eyebrow">Lista · {list.count} obras</p>
                <h3>{list.title}</h3>
                <p>por {list.owner}</p>
                <div className="list-card__footer">
                  <span>
                    <Icon name="bookmark" size={15} /> {list.count} títulos
                  </span>
                  <Link className="text-link" to={getMediaPath(list.posters[0])}>
                    Abrir <Icon name="chevronRight" size={15} />
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
