import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { omdbClient as defaultOmdbClient } from '../../../shared/api/omdb/client'
import { jsonServerResources } from '../../../shared/api/json-server/resources'
import { getMediaTypeLabel } from '../../../entities/media/model/media-type-label'
import MediaPoster from '../../../entities/media/ui/media-poster'
import { announceToLiveRegion } from '../../../shared/lib/accessibility'
import RatingSummary from '../../../entities/rating/ui/rating-summary'
import {
  getRatingEligibility,
  RATING_ELIGIBILITY_REASON,
} from '../../../features/rate-media/model/rating-eligibility'
import RatingEditor from '../../../features/rate-media/ui/rating-editor'
import { useAuthSession } from '../../../shared/lib/use-auth-session'
import SaveMediaControls from '../../../features/save-media/ui/save-media-controls'
import {
  deleteReview,
  getActiveReview,
} from '../../../features/review-media/model/review-media'
import {
  REVIEW_ACTIONS,
  evaluateReviewAction,
} from '../../../features/review-media/model/review-permissions'
import ReviewForm from '../../../features/review-media/ui/review-form'
import PublicReviews from '../../../widgets/public-reviews/ui/public-reviews'
import OmdbFallback from '../../../shared/ui/omdb-fallback'
import { POPULAR_LISTS } from '../../../shared/data/demo-content'
import Icon from '../../../shared/ui/icons'

const DETAIL_STATUS = Object.freeze({
  loading: 'loading',
  success: 'success',
  error: 'error',
})

const OWN_REVIEW_STATUS = Object.freeze({
  loading: 'loading',
  ready: 'ready',
  error: 'error',
})

const ELIGIBILITY_STATUS = Object.freeze({
  loading: 'loading',
  ready: 'ready',
})

const REVIEW_ELIGIBILITY_STATUS = Object.freeze({
  loading: 'loading',
  ready: 'ready',
  error: 'error',
})

function RatingHistogram({ ratings }) {
  const values = [5, 4, 3, 2, 1]
  const counts = values.map(
    (value) => ratings.filter((rating) => Number(rating?.value) === value).length,
  )
  const maxCount = Math.max(...counts, 1)

  if (ratings.length === 0) {
    return null
  }

  return (
    <section className="rating-histogram" aria-labelledby="rating-histogram-title">
      <h3 id="rating-histogram-title">Consenso da comunidade</h3>
      <ul>
        {values.map((value, index) => (
          <li key={value}>
            <span className="rating-histogram__value">{value}★</span>
            <span className="rating-histogram__track">
              <span
                style={{
                  '--histogram-width': `${(counts[index] / maxCount) * 100}%`,
                }}
              />
            </span>
            <span className="rating-histogram__count">{counts[index]}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

const FRIEND_ACTIVITY = [
  {
    name: 'Marina Alves',
    initials: 'MA',
    accent: '#BB2649',
    score: 5,
    detail: 'assistiu há 2 dias',
  },
  {
    name: 'Caio Nogueira',
    initials: 'CN',
    accent: '#2563EB',
    score: 4,
    detail: 'avaliou esta semana',
  },
  {
    name: 'Lia Prado',
    initials: 'LP',
    accent: '#0D9488',
    score: 5,
    detail: 'adicionou à lista',
  },
]

function DetailFacts({ media }) {
  const genres = Array.isArray(media.genres) ? media.genres : []

  return (
    <section className="detail-card detail-facts" aria-labelledby="detail-facts-title">
      <h2 id="detail-facts-title">Ficha técnica</h2>
      <dl className="detail-facts__list">
        <div>
          <dt>Formato</dt>
          <dd>{getMediaTypeLabel(media.type)}</dd>
        </div>
        <div>
          <dt>Ano</dt>
          <dd>{media.year ?? '—'}</dd>
        </div>
        <div>
          <dt>Nota IMDb</dt>
          <dd>{media.imdbRating ?? '—'}</dd>
        </div>
        <div>
          <dt>Gêneros</dt>
          <dd>
            {genres.length > 0 ? (
              <span className="pill-row">
                {genres.map((genre) => (
                  <span key={genre} className="pill">
                    {genre}
                  </span>
                ))}
              </span>
            ) : (
              '—'
            )}
          </dd>
        </div>
      </dl>

      <div className="streaming-block">
        <h3>Onde assistir</h3>
        <div className="streaming-row">
          <span>Max</span>
          <span>Prime Video</span>
          <span>Apple TV</span>
        </div>
        <p>Disponibilidade ilustrativa para demonstração.</p>
      </div>
    </section>
  )
}

function SocialAside() {
  return (
    <aside className="detail-right" aria-label="Contexto social">
      <section className="detail-card" aria-labelledby="friends-activity-title">
        <h2 id="friends-activity-title">Atividade dos amigos</h2>
        <ul className="friend-activity">
          {FRIEND_ACTIVITY.map((friend) => (
            <li key={friend.name}>
              <span
                className="avatar avatar--sm"
                style={{ '--avatar-accent': friend.accent }}
                aria-hidden="true"
              >
                {friend.initials}
              </span>
              <span className="friend-activity__body">
                <strong>{friend.name}</strong>
                <span>{friend.detail}</span>
              </span>
              <span className="friend-activity__score">
                <Icon name="star" size={13} filled />
                {friend.score}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="detail-card" aria-labelledby="lists-including-title">
        <h2 id="lists-including-title">Listas que incluem esta obra</h2>
        <ul className="mini-list-stack">
          {POPULAR_LISTS.slice(0, 2).map((list) => (
            <li key={list.id}>
              <strong>{list.title}</strong>
              <span>{list.count} obras · por {list.owner}</span>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  )
}

function RatingSection({ userId, mediaId, isAuthenticated, resources }) {
  const [ratings, setRatings] = useState([])
  const [reloadToken, setReloadToken] = useState(0)
  const [eligibility, setEligibility] = useState({
    status: ELIGIBILITY_STATUS.loading,
    eligible: false,
    reason: null,
  })

  useEffect(() => {
    let active = true

    resources.ratings
      .listByMedia(mediaId)
      .then((items) => {
        if (active) {
          setRatings(Array.isArray(items) ? items : [])
        }
      })
      .catch(() => {
        if (active) {
          setRatings([])
        }
      })

    return () => {
      active = false
    }
  }, [mediaId, resources, reloadToken])

  useEffect(() => {
    let active = true

    if (!isAuthenticated || !userId || !mediaId) {
      return undefined
    }

    resources.catalogItems
      .findByUserAndMedia({ userId, mediaId })
      .then((catalogItem) => {
        if (!active) {
          return
        }

        setEligibility({
          status: ELIGIBILITY_STATUS.ready,
          ...getRatingEligibility({
            isAuthenticated,
            userId,
            mediaId,
            catalogItem,
          }),
        })
      })
      .catch(() => {
        if (!active) {
          return
        }

        setEligibility({
          status: ELIGIBILITY_STATUS.ready,
          eligible: false,
          reason: RATING_ELIGIBILITY_REASON.CATALOG_LOOKUP_FAILED,
          catalogItem: null,
        })
      })

    return () => {
      active = false
    }
  }, [isAuthenticated, userId, mediaId, resources])

  const handleRated = useCallback(() => {
    setReloadToken((token) => token + 1)
  }, [])

  const userRating = ratings.find(
    (rating) => rating?.userId === userId && rating?.mediaId === mediaId,
  )
  const isCheckingEligibility =
    isAuthenticated &&
    Boolean(userId && mediaId) &&
    eligibility.status === ELIGIBILITY_STATUS.loading

  return (
    <>
      <RatingSummary mediaId={mediaId} ratings={ratings} />
      <RatingHistogram ratings={ratings} />

      {!isAuthenticated ? (
        <RatingEditor
          userId={userId}
          mediaId={mediaId}
          isAuthenticated={false}
          resources={resources}
        />
      ) : isCheckingEligibility ? (
        <p role="status">Verificando se esta mídia está no seu catálogo...</p>
      ) : eligibility.eligible ? (
        <RatingEditor
          userId={userId}
          mediaId={mediaId}
          initialValue={userRating?.value ?? null}
          resources={resources}
          onRated={handleRated}
        />
      ) : (
        <p className="feedback" role="status">
          Salve esta mídia no seu catálogo para avaliá-la.
        </p>
      )}
    </>
  )
}

export default function MediaDetailsPage({
  omdbClient = defaultOmdbClient,
  resources = jsonServerResources,
}) {
  const { mediaId } = useParams()
  const {
    userId,
    isAuthenticated,
    isLoading: isSessionLoading,
    error: sessionError,
    reload: reloadSession,
  } = useAuthSession()

  const [status, setStatus] = useState(DETAIL_STATUS.loading)
  const [media, setMedia] = useState(null)
  const [warning, setWarning] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadToken, setReloadToken] = useState(0)

  const [activeReview, setActiveReview] = useState(null)
  const [ownReviewStatus, setOwnReviewStatus] = useState(
    OWN_REVIEW_STATUS.loading,
  )
  const [reviewError, setReviewError] = useState('')
  const [reviewFeedback, setReviewFeedback] = useState('')
  const [reviewRefreshToken, setReviewRefreshToken] = useState(0)
  const [ownReviewReloadToken, setOwnReviewReloadToken] = useState(0)
  const [reviewEligibilityReloadToken, setReviewEligibilityReloadToken] =
    useState(0)
  const [editFocusToken, setEditFocusToken] = useState(0)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [isDeletingReview, setIsDeletingReview] = useState(false)
  const [reviewEligibility, setReviewEligibility] = useState({
    status: REVIEW_ELIGIBILITY_STATUS.loading,
    eligible: false,
    message: '',
  })

  const isCheckingReviewEligibility = Boolean(
    isAuthenticated &&
      userId &&
      media?.id &&
      reviewEligibility.status === REVIEW_ELIGIBILITY_STATUS.loading,
  )
  const canMutateReview = Boolean(
    isAuthenticated &&
      reviewEligibility.status === REVIEW_ELIGIBILITY_STATUS.ready &&
      reviewEligibility.eligible,
  )
  const canLoadOwnReview = Boolean(canMutateReview && userId && media?.id)

  useEffect(() => {
    let active = true

    omdbClient
      .getMediaDetails({ imdbId: mediaId })
      .then((details) => {
        if (!active) {
          return
        }

        setMedia(details)
        setStatus(DETAIL_STATUS.success)
      })
      .catch(async (error) => {
        try {
          const localMedia = await resources.media.getById(mediaId)

          if (!active) {
            return
          }

          if (localMedia) {
            setMedia(localMedia)
            setWarning(
              'Não foi possível consultar a OMDb. Exibindo os dados salvos no catálogo local.',
            )
            setStatus(DETAIL_STATUS.success)
            return
          }
        } catch {
          // Falha do fallback local é tratada abaixo com a mensagem da OMDb.
        }

        if (!active) {
          return
        }

        setMedia(null)
        setErrorMessage(
          error?.message ?? 'Não foi possível carregar os detalhes da mídia.',
        )
        setStatus(DETAIL_STATUS.error)
      })

    return () => {
      active = false
    }
  }, [mediaId, omdbClient, resources, reloadToken])

  useEffect(() => {
    let active = true

    if (!isAuthenticated || !userId || !media?.id) {
      setReviewEligibility({
        status: REVIEW_ELIGIBILITY_STATUS.ready,
        eligible: false,
        message: '',
      })
      return undefined
    }

    setReviewEligibility({
      status: REVIEW_ELIGIBILITY_STATUS.loading,
      eligible: false,
      message: '',
    })

    resources.catalogItems
      .findByUserAndMedia({
        userId,
        mediaId: media.id,
      })
      .then((catalogItem) => {
        if (!active) {
          return
        }

        if (catalogItem) {
          setReviewEligibility({
            status: REVIEW_ELIGIBILITY_STATUS.ready,
            eligible: true,
            message: '',
          })
          return
        }

        setReviewEligibility({
          status: REVIEW_ELIGIBILITY_STATUS.ready,
          eligible: false,
          message: 'Salve esta mídia no seu catálogo para publicar ou editar uma resenha.',
        })
      })
      .catch((error) => {
        if (!active) {
          return
        }

        setReviewEligibility({
          status: REVIEW_ELIGIBILITY_STATUS.error,
          eligible: false,
          message:
            error?.message ??
            'Não foi possível verificar se esta mídia está no seu catálogo.',
        })
      })

    return () => {
      active = false
    }
  }, [isAuthenticated, userId, media?.id, resources, reviewEligibilityReloadToken])

  useEffect(() => {
    let active = true

    if (!canLoadOwnReview) {
      return undefined
    }

    getActiveReview({ userId, mediaId: media.id, resources })
      .then((review) => {
        if (!active) {
          return
        }

        setActiveReview(review)
        setOwnReviewStatus(OWN_REVIEW_STATUS.ready)
      })
      .catch((error) => {
        if (!active) {
          return
        }

        setReviewError(
          error?.message ?? 'Não foi possível carregar sua resenha.',
        )
        setOwnReviewStatus(OWN_REVIEW_STATUS.error)
      })

    return () => {
      active = false
    }
  }, [
    canLoadOwnReview,
    userId,
    media?.id,
    resources,
    ownReviewReloadToken,
  ])

  // Visitantes nunca possuem resenha própria carregada, mesmo que o estado
  // local ainda guarde dados de uma sessão anterior.
  const effectiveActiveReview = canLoadOwnReview ? activeReview : null
  const effectiveOwnReviewStatus = canLoadOwnReview
    ? ownReviewStatus
    : OWN_REVIEW_STATUS.ready

  function refreshReviewContent() {
    setOwnReviewReloadToken((token) => token + 1)
    setReviewRefreshToken((token) => token + 1)
  }

  function handleReviewPublished() {
    setReviewError('')
    refreshReviewContent()
  }

  function handleEditReview(review) {
    const decision = evaluateReviewAction({
      action: REVIEW_ACTIONS.edit,
      isAuthenticated,
      currentUserId: userId,
      review,
    })

    if (!decision.allowed) {
      setReviewError(decision.message)
      announceToLiveRegion(decision.message, { politeness: 'assertive' })
      return
    }

    setActiveReview(review)
    setReviewError('')
    setReviewFeedback(
      'Editando sua resenha. O formulário acima está pronto para alterações.',
    )
    setEditFocusToken((token) => token + 1)
  }

  function handleDeleteReview(review) {
    const decision = evaluateReviewAction({
      action: REVIEW_ACTIONS.delete,
      isAuthenticated,
      currentUserId: userId,
      review,
    })

    if (!decision.allowed) {
      setReviewError(decision.message)
      announceToLiveRegion(decision.message, { politeness: 'assertive' })
      return
    }

    setPendingDelete(review)
    setReviewFeedback('')
    setReviewError('')
  }

  function handleCancelDelete() {
    setPendingDelete(null)
  }

  async function handleConfirmDelete() {
    if (!pendingDelete || isDeletingReview) {
      return
    }

    setIsDeletingReview(true)
    setReviewError('')

    try {
      await deleteReview({
        reviewId: pendingDelete.id,
        userId,
        resources,
      })

      setPendingDelete(null)
      setReviewFeedback('Resenha excluída com sucesso.')
      announceToLiveRegion('Resenha excluída com sucesso.')
      refreshReviewContent()
    } catch (error) {
      const message =
        error?.message ?? 'Não foi possível excluir sua resenha.'
      setReviewError(message)
      announceToLiveRegion(message, { politeness: 'assertive' })
    } finally {
      setIsDeletingReview(false)
    }
  }

  return (
    <main className="media-details-page">
      <p className="back-link">
        <Link to="/catalog">← Voltar para o catálogo</Link>
      </p>

      {status === DETAIL_STATUS.loading && (
        <p role="status">Carregando detalhes da mídia...</p>
      )}

      {status === DETAIL_STATUS.error && (
        <OmdbFallback
          error={errorMessage}
          title="Não foi possível carregar os detalhes da mídia."
          onRetry={() => {
            setStatus(DETAIL_STATUS.loading)
            setWarning('')
            setErrorMessage('')
            setReloadToken((token) => token + 1)
          }}
        />
      )}

      {status === DETAIL_STATUS.success && media && (
        <>
          <header className="detail-hero">
            <div
              className="detail-hero__backdrop"
              style={
                media.posterUrl
                  ? { backgroundImage: `url(${media.posterUrl})` }
                  : undefined
              }
              aria-hidden="true"
            />
            <div className="detail-hero__veil" aria-hidden="true" />
            <div className="detail-hero__content">
              <p className="eyebrow">{getMediaTypeLabel(media.type)}</p>
              <h1 id="media-title">{media.title}</h1>
              <p className="detail-hero__meta">
                {media.year}
                {media.imdbRating !== null && media.imdbRating !== undefined
                  ? ` · IMDb ${media.imdbRating}`
                  : ''}
                {Array.isArray(media.genres) && media.genres.length > 0
                  ? ` · ${media.genres.join(' · ')}`
                  : ''}
              </p>
              <div className="detail-hero__actions">
                <a className="button" href="#user-actions">
                  Avaliar / Registrar
                </a>
                <Link
                  className="button button--secondary"
                  to={`/public/media/${media.id}`}
                >
                  Página pública
                </Link>
              </div>
            </div>
          </header>

          {warning && (
            <p className="feedback feedback--warning" role="status">
              {warning}
            </p>
          )}

          <div className="detail-layout">
            <aside className="detail-left" aria-label="Ações e ficha técnica">
              <div className="detail-poster-wrap">
                <MediaPoster
                  className="media-details__poster"
                  src={media.posterUrl}
                  alt={`Capa de ${media.title}`}
                  loading="eager"
                />
              </div>

              <div id="user-actions" className="detail-actions">
                {isSessionLoading && <p role="status">Carregando sessão...</p>}

                {!isSessionLoading && sessionError && (
                  <div className="feedback feedback--error" role="alert">
                    <p>
                      Não foi possível carregar a sessão:{' '}
                      {sessionError.message ?? 'erro desconhecido.'}
                    </p>
                    <button
                      type="button"
                      className="button button--secondary"
                      onClick={reloadSession}
                    >
                      Tentar novamente
                    </button>
                  </div>
                )}

                {!isSessionLoading && !sessionError && (
                  <>
                    <SaveMediaControls
                      key={media.id}
                      userId={userId}
                      media={media}
                      isAuthenticated={isAuthenticated}
                      resources={resources}
                    />
                    <RatingSection
                      key={`${media.id}::${userId ?? ''}::${isAuthenticated}`}
                      userId={userId}
                      mediaId={mediaId}
                      isAuthenticated={isAuthenticated}
                      resources={resources}
                    />
                  </>
                )}
              </div>

              <DetailFacts media={media} />
            </aside>

            <div className="detail-center">
              <section
                className="detail-card detail-overview"
                aria-labelledby="synopsis-title"
              >
                <p className="eyebrow">Sobre a obra</p>
                <h2 id="synopsis-title">Sinopse</h2>
                <p>{media.plot ?? 'Sinopse não disponível.'}</p>
              </section>

              <section
                className="media-reviews detail-card"
                aria-label="Resenhas da mídia"
              >
                <p className="eyebrow">Comunidade</p>
                <h2>Resenhas e avaliações</h2>

                {effectiveOwnReviewStatus === OWN_REVIEW_STATUS.loading && (
                  <p role="status">Carregando sua resenha...</p>
                )}

                {effectiveOwnReviewStatus === OWN_REVIEW_STATUS.error && (
                  <div className="feedback feedback--error" role="alert">
                    <p>{reviewError}</p>
                    <button
                      type="button"
                      className="button button--secondary"
                      onClick={() => {
                        setReviewError('')
                        setOwnReviewStatus(OWN_REVIEW_STATUS.loading)
                        setOwnReviewReloadToken((token) => token + 1)
                      }}
                    >
                      Tentar novamente
                    </button>
                  </div>
                )}

                {!isAuthenticated && (
                  <ReviewForm
                    userId={userId}
                    mediaId={media.id}
                    review={effectiveActiveReview}
                    isAuthenticated={isAuthenticated}
                    resources={resources}
                    focusToken={editFocusToken}
                    onPublished={handleReviewPublished}
                  />
                )}

                {isAuthenticated && isCheckingReviewEligibility && (
                  <p role="status">
                    Verificando se esta mídia está no seu catálogo...
                  </p>
                )}

                {isAuthenticated &&
                  !isCheckingReviewEligibility &&
                  reviewEligibility.status === REVIEW_ELIGIBILITY_STATUS.error && (
                  <div className="feedback feedback--error" role="alert">
                    <p>{reviewEligibility.message}</p>
                    <button
                      type="button"
                      className="button button--secondary"
                      onClick={() =>
                        setReviewEligibilityReloadToken((token) => token + 1)
                      }
                    >
                      Tentar novamente
                    </button>
                  </div>
                )}

                {isAuthenticated &&
                  !isCheckingReviewEligibility &&
                  reviewEligibility.status === REVIEW_ELIGIBILITY_STATUS.ready &&
                  !reviewEligibility.eligible && (
                  <p className="feedback" role="status">
                    {reviewEligibility.message}
                  </p>
                )}

                {isAuthenticated &&
                  canMutateReview &&
                  effectiveOwnReviewStatus !== OWN_REVIEW_STATUS.error && (
                  <ReviewForm
                    userId={userId}
                    mediaId={media.id}
                    review={effectiveActiveReview}
                    isAuthenticated={isAuthenticated}
                    resources={resources}
                    focusToken={editFocusToken}
                    onPublished={handleReviewPublished}
                  />
                )}

                {isAuthenticated && canMutateReview && pendingDelete && (
                  <div
                    className="feedback feedback--warning"
                    role="alertdialog"
                    aria-labelledby="delete-review-heading"
                    aria-describedby="delete-review-description"
                  >
                    <p id="delete-review-heading">
                      Excluir sua resenha?
                    </p>
                    <p id="delete-review-description">
                      O texto deixará de aparecer na área pública desta mídia.
                    </p>
                    <div className="review-actions">
                      <button
                        type="button"
                        className="button button--danger"
                        onClick={handleConfirmDelete}
                        disabled={isDeletingReview}
                      >
                        {isDeletingReview
                          ? 'Excluindo...'
                          : 'Confirmar exclusão'}
                      </button>
                      <button
                        type="button"
                        className="button button--secondary"
                        onClick={handleCancelDelete}
                        disabled={isDeletingReview}
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}

                {reviewError &&
                  effectiveOwnReviewStatus !== OWN_REVIEW_STATUS.error && (
                  <p className="feedback feedback--error" role="alert">
                    {reviewError}
                  </p>
                )}

                {reviewFeedback && (
                  <p className="feedback feedback--success" role="status">
                    {reviewFeedback}
                  </p>
                )}

                <PublicReviews
                  mediaId={media.id}
                  currentUserId={userId}
                  isAuthenticated={isAuthenticated}
                  resources={resources}
                  refreshToken={reviewRefreshToken}
                  onEditReview={canMutateReview ? handleEditReview : undefined}
                  onDeleteReview={canMutateReview ? handleDeleteReview : undefined}
                />
              </section>
            </div>

            <SocialAside />
          </div>
        </>
      )}
    </main>
  )
}
