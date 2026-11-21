import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { routePaths, getMediaPath } from '../../../app/routes/paths'
import { isOperatorRole } from '../../../entities/user/model/user-role'
import UserAvatar from '../../../entities/user/ui/user-avatar'
import PosterArt from '../../../entities/media/ui/poster-art'
import { JsonServerClientError } from '../../../shared/api/json-server/client'
import { jsonServerResources } from '../../../shared/api/json-server/resources'
import { STATUS_META } from '../../../shared/data/demo-content'
import { authSessionGateway } from '../../../shared/lib/auth-session'
import { useAuthSession } from '../../../shared/lib/use-auth-session'
import Icon from '../../../shared/ui/icons'
import ProfileEditor from '../../../widgets/profile-editor/ui/profile-editor'

const STATUS_KEYS = Object.keys(STATUS_META)

function buildActor({ isAuthenticated, user, userId }) {
  return {
    isAuthenticated,
    user,
    userId,
    role: user?.role ?? null,
  }
}

function normalizeCatalogStatus(status) {
  return status === 'watched' ? 'completed' : status
}

function formatAverage(ratings) {
  if (!ratings.length) {
    return '—'
  }

  const average =
    ratings.reduce((total, rating) => total + Number(rating.value || 0), 0) /
    ratings.length

  return average.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
}

function buildStatusDistribution(items) {
  const counts = STATUS_KEYS.reduce((result, status) => {
    result[status] = 0
    return result
  }, {})

  items.forEach((item) => {
    const status = normalizeCatalogStatus(item.status)
    if (Object.prototype.hasOwnProperty.call(counts, status)) {
      counts[status] += 1
    }
  })

  const total = items.length || 1
  return STATUS_KEYS.map((status) => ({
    status,
    value: Math.round((counts[status] / total) * 100),
  }))
}

function buildGenres(media) {
  const counts = new Map()

  media.forEach((entry) => {
    ;(entry.genres ?? []).forEach((genre) => {
      counts.set(genre, (counts.get(genre) ?? 0) + 1)
    })
  })

  const max = Math.max(...counts.values(), 1)
  return Array.from(counts.entries())
    .sort(([, left], [, right]) => right - left)
    .slice(0, 4)
    .map(([label, value]) => ({
      label,
      value: Math.round((value / max) * 100),
    }))
}

export default function ProfilePage({
  resources = jsonServerResources,
  sessionGateway = authSessionGateway,
}) {
  const {
    isLoading: isSessionLoading,
    isAuthenticated,
    user,
    userId,
    error,
  } = useAuthSession(sessionGateway)
  const actor = useMemo(
    () => buildActor({ isAuthenticated, user, userId }),
    [isAuthenticated, user, userId],
  )

  const [profile, setProfile] = useState(null)
  const [profileError, setProfileError] = useState('')
  const [isLoadingProfile, setIsLoadingProfile] = useState(true)
  const [library, setLibrary] = useState({
    items: [],
    ratings: [],
    media: [],
  })
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(true)
  const [libraryError, setLibraryError] = useState('')

  useEffect(() => {
    if (isSessionLoading || !isAuthenticated || !userId) {
      return
    }

    let active = true
    setIsLoadingProfile(true)
    setProfileError('')

    resources.users
      .getByIdForActor({ actor, id: userId })
      .then((result) => {
        if (active) {
          setProfile(result)
        }
      })
      .catch((requestError) => {
        if (!active) {
          return
        }

        if (
          requestError instanceof JsonServerClientError &&
          requestError.code === 'UNAUTHORIZED'
        ) {
          setProfileError('Não foi possível consultar os dados do perfil.')
          return
        }

        setProfileError('Não foi possível carregar o perfil no momento.')
      })
      .finally(() => {
        if (active) {
          setIsLoadingProfile(false)
        }
      })

    return () => {
      active = false
    }
  }, [actor, isAuthenticated, isSessionLoading, resources, userId])

  useEffect(() => {
    if (isSessionLoading || !isAuthenticated || !userId) {
      return
    }

    if (
      !resources.catalogItems?.listByUser ||
      !resources.ratings?.listByUser ||
      !resources.media?.listByIds
    ) {
      setIsLoadingLibrary(false)
      return
    }

    let active = true
    setIsLoadingLibrary(true)
    setLibraryError('')

    Promise.all([
      resources.catalogItems.listByUser(userId),
      resources.ratings.listByUser(userId),
    ])
      .then(async ([items, ratings]) => {
        const media = await resources.media.listByIds(
          items.map((item) => item.mediaId),
        )

        if (active) {
          setLibrary({ items, ratings, media })
        }
      })
      .catch(() => {
        if (active) {
          setLibraryError('Não foi possível carregar seu catálogo agora.')
        }
      })
      .finally(() => {
        if (active) {
          setIsLoadingLibrary(false)
        }
      })

    return () => {
      active = false
    }
  }, [isAuthenticated, isSessionLoading, resources, userId])

  if (isSessionLoading) {
    return (
      <main className="page-shell">
        <p role="status">Carregando sessão...</p>
      </main>
    )
  }

  if (!isAuthenticated) {
    return (
      <main className="page-shell">
        <p className="feedback feedback--warning" role="alert">
          Você precisa entrar para acessar o perfil.
        </p>
        <p>
          <Link className="text-link" to={routePaths.login}>
            Ir para login
          </Link>
        </p>
      </main>
    )
  }

  if (error) {
    return (
      <main className="page-shell">
        <p className="feedback feedback--error" role="alert">
          Não foi possível carregar a sessão do perfil.
        </p>
      </main>
    )
  }

  const displayedProfile = profile ?? user
  const mediaById = new Map(library.media.map((media) => [media.id, media]))
  const completedCount = library.items.filter(
    (item) => normalizeCatalogStatus(item.status) === 'completed',
  ).length
  const statusDistribution = buildStatusDistribution(library.items)
  const genres = buildGenres(library.media)
  const metrics = [
    { label: 'Mídias', value: String(library.items.length) },
    { label: 'Concluídas', value: String(completedCount) },
    { label: 'Avaliações', value: String(library.ratings.length) },
    { label: 'Média', value: formatAverage(library.ratings) },
  ]

  return (
    <main className="page-shell profile-page">
      <section className="profile-hero" aria-labelledby="profile-name">
        <div className="profile-hero__cover" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="profile-hero__content">
          <UserAvatar user={displayedProfile} size="lg" />
          <div className="profile-hero__identity">
            <p className="eyebrow">Perfil · @{displayedProfile?.username}</p>
            <h1 id="profile-name">Seu perfil</h1>
            <p>
              <strong>{displayedProfile?.displayName}</strong>
              {' — '}
              {displayedProfile?.bio || 'Ainda sem bio informada.'}
            </p>
          </div>
          <div className="profile-hero__actions">
            <Link className="button" to={routePaths.catalog}>
              <Icon name="bookmark" size={17} />
              Meu catálogo
            </Link>
          </div>
        </div>

        <dl className="profile-metrics">
          {metrics.map((metric) => (
            <div key={metric.label}>
              <dt>{metric.label}</dt>
              <dd>{metric.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {isLoadingProfile || isLoadingLibrary ? (
        <p role="status">Carregando dados do perfil...</p>
      ) : null}

      {profileError || libraryError ? (
        <p className="feedback feedback--error" role="alert">
          {profileError || libraryError}
        </p>
      ) : null}

      {displayedProfile && (
        <section className="content-section" aria-labelledby="account-title">
          <header className="section-heading">
            <div>
              <p className="eyebrow">Conta</p>
              <h2 id="account-title">{displayedProfile.displayName}</h2>
            </div>
          </header>
          <dl>
            <div>
              <dt>E-mail</dt>
              <dd>{displayedProfile.email}</dd>
            </div>
          </dl>
        </section>
      )}

      {displayedProfile && (
        <ProfileEditor
          profile={displayedProfile}
          actor={actor}
          resources={resources}
          onSaved={setProfile}
        />
      )}

      <div className="profile-layout">
        <div className="profile-main">
          <section className="content-section" aria-labelledby="saved-media-title">
            <header className="section-heading">
              <div>
                <p className="eyebrow">Sua biblioteca</p>
                <h2 id="saved-media-title">Mídias salvas</h2>
              </div>
              <Link className="text-link" to={routePaths.catalog}>
                Ver catálogo <Icon name="chevronRight" size={15} />
              </Link>
            </header>

            {library.items.length === 0 ? (
              <div className="empty-state">
                <p>Seu catálogo ainda está vazio.</p>
                <Link className="button button--secondary" to={routePaths.explore}>
                  Explorar mídias
                </Link>
              </div>
            ) : (
              <ul className="favorites-grid">
                {library.items.slice(0, 6).map((item) => {
                  const media = mediaById.get(item.mediaId)
                  if (!media) {
                    return null
                  }

                  return (
                    <li key={item.id}>
                      <Link to={getMediaPath(media.id)} className="favorite-card">
                        <PosterArt
                          src={media.posterUrl}
                          title={media.title}
                          year={media.year}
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
            )}
          </section>

          <section className="content-section" aria-labelledby="genres-title">
            <header className="section-heading">
              <div>
                <p className="eyebrow">Seu gosto</p>
                <h2 id="genres-title">Gêneros mais consumidos</h2>
              </div>
            </header>
            {genres.length === 0 ? (
              <p className="feedback">Os gêneros aparecem conforme você salva mídias.</p>
            ) : (
              <ul className="genre-bars">
                {genres.map((genre) => (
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
            )}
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
              {statusDistribution.map((entry) => (
                <span
                  key={entry.status}
                  className={`status-segments__part status-segments__part--${STATUS_META[entry.status].tone}`}
                  style={{ '--segment-width': `${entry.value}%` }}
                />
              ))}
            </div>

            <ul className="status-legend">
              {statusDistribution.map((entry) => (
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
          </section>
        </aside>
      </div>

      <section className="content-section">
        {isOperatorRole(displayedProfile?.role) ? (
          <p>
            Como operador, você pode acessar a consulta administrativa em{' '}
            <Link className="text-link" to={routePaths.adminUsers}>
              /admin/users
            </Link>
            .
          </p>
        ) : (
          <p className="feedback">
            A listagem administrativa de usuários fica disponível apenas para
            operadores autorizados.
          </p>
        )}
      </section>
    </main>
  )
}
