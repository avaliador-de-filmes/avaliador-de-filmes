import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { getMediaTypeLabel } from '../../../entities/media/model/media-type-label'
import PosterArt from '../../../entities/media/ui/poster-art'
import StatusBadge from '../../../entities/catalog-item/ui/status-badge'
import { getMediaPath, routePaths } from '../../../app/routes/paths'
import {
  DEMO_FEED,
  DEMO_MEDIA,
  WEEKLY_RANKING,
  WATCHING_NOW,
  getDemoMedia,
} from '../../../shared/data/demo-content'
import { useOmdbMedia } from '../../../shared/lib/use-omdb-media'
import MediaSourceNotice from '../../../shared/ui/media-source-notice'
import Icon from '../../../shared/ui/icons'

const HOME_MEDIA_IDS = DEMO_MEDIA.map((media) => media.id)

function StarRating({ value, size = 14 }) {
  return (
    <span className="star-rating" aria-label={`Nota ${value} de 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Icon
          key={star}
          name="star"
          size={size}
          filled={star <= Math.round(value)}
        />
      ))}
    </span>
  )
}

function TrendingCard({ media, isLiked, isSaved, onLike, onSave }) {
  return (
    <li className="trending-card">
      <Link
        className="trending-card__link"
        to={getMediaPath(media.id)}
        aria-label={`Ver detalhes de ${media.title}`}
      />
      <div className="trending-card__poster">
        <PosterArt
          src={media.posterUrl}
          title={media.title}
          year={media.year}
          accent={media.accent}
          loading="lazy"
        />
        <div className="trending-card__overlay">
          <span className="score-pill">
            <Icon name="star" size={13} filled />
            {(media.score ?? 0).toFixed(1)}
          </span>
          <div className="trending-card__actions">
            <button
              type="button"
              className={`poster-action${isLiked ? ' is-active' : ''}`}
              aria-label={`Curtir ${media.title}`}
              aria-pressed={isLiked}
              onClick={onLike}
            >
              <Icon name="heart" size={16} filled={isLiked} />
            </button>
            <Link
              className="poster-action"
              to={getMediaPath(media.id)}
              aria-label={`Ver detalhes de ${media.title}`}
            >
              <Icon name="play" size={16} filled />
            </Link>
            <button
              type="button"
              className={`poster-action${isSaved ? ' is-active' : ''}`}
              aria-label={`Adicionar ${media.title} à lista`}
              aria-pressed={isSaved}
              onClick={onSave}
            >
              <Icon name="bookmark" size={16} filled={isSaved} />
            </button>
          </div>
        </div>
      </div>
      <div className="trending-card__meta">
        <strong>{media.title}</strong>
        <span>
          {media.year} · {getMediaTypeLabel(media.type)}
        </span>
      </div>
    </li>
  )
}

function FeedCard({ item, media }) {
  const [liked, setLiked] = useState(false)
  const [revealed, setRevealed] = useState(!item.hasSpoiler)

  return (
    <article className="feed-card" aria-labelledby={`feed-title-${item.id}`}>
      <header className="feed-card__header">
        <span
          className="avatar avatar--sm"
          style={{ '--avatar-accent': item.user.accent }}
          aria-hidden="true"
        >
          {item.user.initials}
        </span>
        <div className="feed-card__user">
          <p id={`feed-title-${item.id}`}>
            <strong>{item.user.name}</strong>{' '}
            <span>{item.action}</span>
          </p>
          <p className="feed-card__time">{item.time}</p>
        </div>
        <StatusBadge status={item.status} />
      </header>

      <div className="feed-card__body">
        <Link to={getMediaPath(media.id)} className="feed-card__poster">
          <PosterArt
            className="poster-art--feed"
            src={media.posterUrl}
            title={media.title}
            year={media.year}
            accent={media.accent}
          />
        </Link>

        <div className="feed-card__content">
          <div className="feed-card__media-line">
            <Link to={getMediaPath(media.id)}>{media.title}</Link>
            <span>{media.year}</span>
            <StarRating value={item.score} />
          </div>

          {item.hasSpoiler && !revealed ? (
            <div className="spoiler-guard">
              <p>Esta resenha contém spoilers.</p>
              <button
                type="button"
                className="button button--secondary button--sm"
                onClick={() => setRevealed(true)}
              >
                Revelar mesmo assim
              </button>
            </div>
          ) : (
            <p className="feed-card__review">{item.content}</p>
          )}

          <ul className="tag-list" aria-label="Tags da resenha">
            {item.tags.map((tag) => (
              <li key={tag}>#{tag}</li>
            ))}
          </ul>
        </div>
      </div>

      <footer className="feed-card__footer">
        <button
          type="button"
          className={`feed-action${liked ? ' is-active' : ''}`}
          aria-pressed={liked}
          onClick={() => setLiked((current) => !current)}
        >
          <Icon name="heart" size={17} filled={liked} />
          {item.likes + (liked ? 1 : 0)}
        </button>
        <span className="feed-action feed-action--static">
          <Icon name="comment" size={17} />
          {item.comments}
        </span>
        <span className="feed-card__engagement">Resenha da comunidade</span>
      </footer>
    </article>
  )
}

function WatchingWidget({ mediaById }) {
  const [items, setItems] = useState(WATCHING_NOW)

  function increment(id) {
    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, current: Math.min(item.current + 1, item.total) }
          : item,
      ),
    )
  }

  return (
    <section className="side-card" aria-labelledby="watching-now-title">
      <header className="side-card__header">
        <div>
          <p className="eyebrow">Sua lista</p>
          <h2 id="watching-now-title">Assistindo agora</h2>
        </div>
        <Link to={routePaths.catalog} className="text-link">
          Ver tudo
        </Link>
      </header>

      <ul className="watching-list">
        {items.map((item) => {
          const progress = Math.round((item.current / item.total) * 100)
          const media = mediaById[item.mediaId] ?? getDemoMedia(item.mediaId)
          const displayTitle = media?.title ?? item.title

          return (
            <li key={item.id} className="watching-item">
              <PosterArt
                className="poster-art--watching"
                src={media?.posterUrl}
                title={displayTitle}
                year={media?.year}
                accent={media?.accent ?? item.accent}
              />
              <div className="watching-item__body">
                <div className="watching-item__title">
                  <Link to={getMediaPath(item.mediaId)}>{displayTitle}</Link>
                  <span>
                    Ep {item.current}/{item.total}
                  </span>
                </div>
                <div
                  className="progress"
                  role="progressbar"
                  aria-label={`Progresso de ${displayTitle}`}
                  aria-valuemin={0}
                  aria-valuemax={item.total}
                  aria-valuenow={item.current}
                >
                  <span
                    className="progress__bar"
                    style={{ '--progress': `${progress}%` }}
                  />
                </div>
              </div>
              <button
                type="button"
                className="icon-button icon-button--accent"
                onClick={() => increment(item.id)}
                disabled={item.current >= item.total}
                aria-label={`Adicionar episódio em ${displayTitle}`}
              >
                <Icon name="plus" size={16} />
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function RankingWidget({ mediaById }) {
  return (
    <section className="side-card" aria-labelledby="weekly-ranking-title">
      <header className="side-card__header">
        <div>
          <p className="eyebrow">Esta semana</p>
          <h2 id="weekly-ranking-title">Top da comunidade</h2>
        </div>
      </header>

      <ol className="ranking-list">
        {WEEKLY_RANKING.map((entry, index) => {
          const media =
            mediaById[entry.mediaId] ?? getDemoMedia(entry.mediaId)

          if (!media) {
            return null
          }

          return (
            <li key={entry.mediaId}>
              <span className="ranking-list__position">{index + 1}</span>
              <Link to={getMediaPath(media.id)} className="ranking-list__title">
                <strong>{media.title}</strong>
                <span>{media.year}</span>
              </Link>
              <span className="ranking-list__score">
                <Icon name="star" size={13} filled />
                {entry.score.toFixed(1)}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

export default function HomePage() {
  const outletContext = useOutletContext()
  const openQuickLog = outletContext?.openQuickLog
  const { mediaById, mediaList, isLoading, hasFallback, reload } =
    useOmdbMedia(HOME_MEDIA_IDS)
  const [likedTrending, setLikedTrending] = useState(() => new Set())
  const [savedTrending, setSavedTrending] = useState(() => new Set())

  function toggleSet(setter, id) {
    setter((current) => {
      const next = new Set(current)

      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }

      return next
    })
  }

  return (
    <main className="home-page page-shell">
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero__content">
          <p className="eyebrow">Sua próxima obsessão</p>
          <h1 id="home-title">
            O que todo mundo está <span>assistindo agora.</span>
          </h1>
          <p className="home-hero__lead">
            Descubra o que a comunidade está amando, registre o que você
            assistiu e acompanhe suas listas em um só lugar.
          </p>
          <div className="home-hero__actions">
            <Link className="button" to={routePaths.explore}>
              Explorar catálogo
            </Link>
            <button
              type="button"
              className="button button--secondary"
              onClick={openQuickLog}
            >
              <Icon name="plus" size={17} />
              Registrar o que assisti
            </button>
          </div>
          <dl className="home-hero__stats">
            <div>
              <dt>Obras catalogadas</dt>
              <dd>12,4 mil</dd>
            </div>
            <div>
              <dt>Resenhas esta semana</dt>
              <dd>842</dd>
            </div>
            <div>
              <dt>Média da comunidade</dt>
              <dd>
                <Icon name="star" size={15} filled /> 4,2
              </dd>
            </div>
          </dl>
        </div>

        <div className="home-hero__stack" aria-hidden="true">
          {mediaList.slice(2, 5).map((media, index) => (
            <PosterArt
              key={media.id}
              className={`poster-art--hero poster-art--hero-${index + 1}`}
              src={media.posterUrl}
              title={media.title}
              year={media.year}
              accent={media.accent}
              loading="eager"
            />
          ))}
        </div>
      </section>

      <MediaSourceNotice
        isLoading={isLoading}
        hasFallback={hasFallback}
        onRetry={reload}
      />

      <div className="home-layout">
        <div className="home-main">
          <section
            className="content-section"
            aria-labelledby="trending-title"
          >
            <header className="section-heading">
              <div>
                <p className="eyebrow">Em alta</p>
                <h2 id="trending-title">Na comunidade</h2>
              </div>
              <Link className="text-link" to={routePaths.explore}>
                Ver ranking completo <Icon name="chevronRight" size={15} />
              </Link>
            </header>

            <ul className="trending-row">
              {mediaList.slice(0, 6).map((media) => (
                <TrendingCard
                  key={media.id}
                  media={media}
                  isLiked={likedTrending.has(media.id)}
                  isSaved={savedTrending.has(media.id)}
                  onLike={() => toggleSet(setLikedTrending, media.id)}
                  onSave={() => toggleSet(setSavedTrending, media.id)}
                />
              ))}
            </ul>
          </section>

          <section className="content-section" aria-labelledby="feed-title">
            <header className="section-heading">
              <div>
                <p className="eyebrow">Feed social</p>
                <h2 id="feed-title">Resenhas da comunidade</h2>
              </div>
              <button type="button" className="text-link" onClick={openQuickLog}>
                Publicar resenha <Icon name="chevronRight" size={15} />
              </button>
            </header>

            <div className="feed-list">
              {DEMO_FEED.map((item) => {
                const media =
                  mediaById[item.mediaId] ?? getDemoMedia(item.mediaId)

                if (!media) {
                  return null
                }

                return <FeedCard key={item.id} item={item} media={media} />
              })}
            </div>
          </section>
        </div>

        <aside className="home-sidebar" aria-label="Painel pessoal">
          <WatchingWidget mediaById={mediaById} />
          <RankingWidget mediaById={mediaById} />
        </aside>
      </div>
    </main>
  )
}
