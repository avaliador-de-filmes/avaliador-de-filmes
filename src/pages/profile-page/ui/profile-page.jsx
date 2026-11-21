import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import PosterArt from '../../../entities/media/ui/poster-art'
import { getMediaPath, routePaths } from '../../../app/routes/paths'
import { useAuthSession } from '../../../shared/lib/use-auth-session'
import {
  PROFILE,
  STATUS_META,
  getDemoMedia,
} from '../../../shared/data/demo-content'
import { useOmdbMedia } from '../../../shared/lib/use-omdb-media'
import MediaSourceNotice from '../../../shared/ui/media-source-notice'
import Icon from '../../../shared/ui/icons'

const FAVORITE_MEDIA_IDS = PROFILE.favorites

function getInitials(name) {
  return String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.slice(0, 1).toUpperCase())
    .join('')
}

export default function ProfilePage() {
  const outletContext = useOutletContext()
  const openQuickLog = outletContext?.openQuickLog
  const { user } = useAuthSession()
  const [feedback, setFeedback] = useState('')
  const { mediaById, isLoading, hasFallback, reload } =
    useOmdbMedia(FAVORITE_MEDIA_IDS)

  const displayName = user?.displayName ?? PROFILE.user.displayName
  const initials = getInitials(displayName) || PROFILE.user.initials

  return (
    <main className="page-shell profile-page">
      <section className="profile-hero" aria-labelledby="profile-name">
        <div className="profile-hero__cover" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="profile-hero__content">
          <span className="avatar avatar--xl" aria-hidden="true">
            {initials}
          </span>
          <div className="profile-hero__identity">
            <p className="eyebrow">{PROFILE.user.handle}</p>
            <h1 id="profile-name">{displayName}</h1>
            <p>{PROFILE.user.bio}</p>
          </div>
          <div className="profile-hero__actions">
            <button
              type="button"
              className="button button--secondary"
              onClick={() => setFeedback('Edição de perfil disponível em breve.')}
            >
              Editar perfil
            </button>
            <button type="button" className="button" onClick={openQuickLog}>
              <Icon name="plus" size={17} />
              Registrar
            </button>
          </div>
        </div>

        <dl className="profile-metrics">
          {PROFILE.metrics.map((metric) => (
            <div key={metric.label}>
              <dt>{metric.label}</dt>
              <dd>{metric.value}</dd>
            </div>
          ))}
        </dl>
      </section>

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

      <div className="profile-layout">
        <div className="profile-main">
          <section className="content-section" aria-labelledby="favorites-title">
            <header className="section-heading">
              <div>
                <p className="eyebrow">Vitrine</p>
                <h2 id="favorites-title">Favoritos da vida</h2>
              </div>
              <Link className="text-link" to={routePaths.catalog}>
                Ver catálogo <Icon name="chevronRight" size={15} />
              </Link>
            </header>

            <ul className="favorites-grid">
              {PROFILE.favorites.map((mediaId) => {
                const media =
                  mediaById[mediaId] ?? getDemoMedia(mediaId)

                if (!media) {
                  return null
                }

                return (
                  <li key={mediaId}>
                    <Link to={getMediaPath(media.id)} className="favorite-card">
                      <PosterArt
                        src={media.posterUrl}
                        title={media.title}
                        year={media.year}
                        accent={media.accent}
                      />
                      <span>
                        <strong>{media.title}</strong>
                        <span>{media.year}</span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="content-section" aria-labelledby="genres-title">
            <header className="section-heading">
              <div>
                <p className="eyebrow">Seu gosto</p>
                <h2 id="genres-title">Gêneros mais consumidos</h2>
              </div>
            </header>

            <ul className="genre-bars">
              {PROFILE.genres.map((genre) => (
                <li key={genre.label}>
                  <div className="genre-bars__label">
                    <span>{genre.label}</span>
                    <strong>{genre.value}%</strong>
                  </div>
                  <div
                    className="genre-bars__track"
                    role="progressbar"
                    aria-label={`${genre.label}: ${genre.value}%`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={genre.value}
                  >
                    <span style={{ '--bar-width': `${genre.value}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="profile-sidebar">
          <section className="side-card" aria-labelledby="status-title">
            <header className="side-card__header">
              <div>
                <p className="eyebrow">Dashboard</p>
                <h2 id="status-title">Sua atividade</h2>
              </div>
            </header>

            <div className="status-segments" aria-hidden="true">
              {PROFILE.statusDistribution.map((entry) => (
                <span
                  key={entry.status}
                  className={`status-segments__part status-segments__part--${STATUS_META[entry.status].tone}`}
                  style={{ '--segment-width': `${entry.value}%` }}
                />
              ))}
            </div>

            <ul className="status-legend">
              {PROFILE.statusDistribution.map((entry) => (
                <li key={entry.status}>
                  <span
                    className={`status-dot status-dot--${STATUS_META[entry.status].tone}`}
                    aria-hidden="true"
                  />
                  {STATUS_META[entry.status].label}
                  <strong>{entry.value}%</strong>
                </li>
              ))}
            </ul>

            <div className="activity-summary">
              <p>
                <Icon name="clock" size={17} />
                <span>
                  <strong>1.284 h</strong>
                  tempo total assistido
                </span>
              </p>
              <p>
                <Icon name="check" size={17} />
                <span>
                  <strong>62%</strong>
                  das obras concluídas
                </span>
              </p>
            </div>
          </section>

          <section className="side-card side-card--accent" aria-labelledby="profile-cta-title">
            <p className="eyebrow">Continue a conversa</p>
            <h2 id="profile-cta-title">O que você assistiu hoje?</h2>
            <p>
              Um registro rápido mantém seu perfil e suas recomendações sempre
              atualizados.
            </p>
            <button type="button" className="button" onClick={openQuickLog}>
              <Icon name="plus" size={17} />
              Fazer um log
            </button>
          </section>
        </aside>
      </div>
    </main>
  )
}
