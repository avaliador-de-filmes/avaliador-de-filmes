import { useEffect, useRef, useState } from 'react'
import PosterArt from '../../../entities/media/ui/poster-art'
import { getMediaTypeLabel } from '../../../entities/media/model/media-type-label'
import { DEMO_MEDIA } from '../../../shared/data/demo-content'
import { useOmdbMedia } from '../../../shared/lib/use-omdb-media'
import Icon from '../../../shared/ui/icons'

const QUICK_LOG_MEDIA_IDS = DEMO_MEDIA.map((media) => media.id)

const QUICK_LOG_STORAGE_KEY = 'avaliador.quick-log.entries'

function getTodayDate() {
  return new Date().toISOString().slice(0, 10)
}

function readStoredEntries() {
  try {
    const raw = window.localStorage.getItem(QUICK_LOG_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []

    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function QuickLogModal({
  mediaOptions,
  initialMediaId,
  onClose,
  onSaved,
}) {
  const selectRef = useRef(null)
  const { mediaList } = useOmdbMedia(QUICK_LOG_MEDIA_IDS)
  const options = mediaOptions ?? mediaList
  const [mediaId, setMediaId] = useState(
    initialMediaId ?? options[0]?.id ?? '',
  )
  const [watchedAt, setWatchedAt] = useState(getTodayDate)
  const [rating, setRating] = useState(4)
  const [isRewatch, setIsRewatch] = useState(false)
  const [hasSpoiler, setHasSpoiler] = useState(false)
  const [review, setReview] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const selectedMedia = options.find((media) => media.id === mediaId)

  useEffect(() => {
    selectRef.current?.focus()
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

  function handleSubmit(event) {
    event.preventDefault()

    if (!selectedMedia) {
      setErrorMessage('Escolha uma mídia para registrar.')
      return
    }

    const entry = {
      id: `log_${crypto.randomUUID()}`,
      mediaId: selectedMedia.id,
      title: selectedMedia.title,
      watchedAt,
      rating,
      isRewatch,
      hasSpoiler,
      review: review.trim(),
      createdAt: new Date().toISOString(),
    }

    try {
      const entries = readStoredEntries()
      window.localStorage.setItem(
        QUICK_LOG_STORAGE_KEY,
        JSON.stringify([entry, ...entries].slice(0, 50)),
      )
      onSaved?.(`${selectedMedia.title} registrado no seu histórico.`)
    } catch {
      onSaved?.('Registro concluído nesta sessão.')
    }

    onClose()
  }

  return (
    <div className="modal-shell" role="presentation" onMouseDown={onClose}>
      <section
        className="quick-log"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-log-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="quick-log__header">
          <div>
            <p className="eyebrow">Log rápido</p>
            <h2 id="quick-log-title">Registrar o que você assistiu</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Fechar registro rápido"
          >
            <Icon name="close" size={18} />
          </button>
        </header>

        <form className="quick-log__form" onSubmit={handleSubmit}>
          <div className="quick-log__preview">
            {selectedMedia && (
              <PosterArt
                className="poster-art--mini"
                src={selectedMedia.posterUrl}
                title={selectedMedia.title}
                year={selectedMedia.year}
                accent={selectedMedia.accent}
              />
            )}
            <div>
              <strong>{selectedMedia?.title}</strong>
              <span>
                {selectedMedia?.year} ·{' '}
                {selectedMedia ? getMediaTypeLabel(selectedMedia.type) : ''}
              </span>
            </div>
          </div>

          <div className="field">
            <label htmlFor="quick-log-media">Mídia</label>
            <select
              ref={selectRef}
              id="quick-log-media"
              value={mediaId}
              onChange={(event) => setMediaId(event.target.value)}
            >
              {options.map((media) => (
                <option key={media.id} value={media.id}>
                  {media.title} ({media.year})
                </option>
              ))}
            </select>
          </div>

          <div className="quick-log__row">
            <div className="field">
              <label htmlFor="quick-log-date">
                <Icon name="calendar" size={15} /> Data assistida
              </label>
              <input
                id="quick-log-date"
                type="date"
                value={watchedAt}
                onChange={(event) => setWatchedAt(event.target.value)}
              />
            </div>

            <fieldset className="quick-log__rating">
              <legend>Sua nota</legend>
              <div className="quick-log__stars">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    className="quick-log__star"
                    aria-label={`Nota ${value}`}
                    aria-pressed={rating === value}
                    onClick={() => setRating(value)}
                  >
                    <Icon name="star" size={20} filled={value <= rating} />
                  </button>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="quick-log__toggles">
            <label className="checkbox">
              <input
                type="checkbox"
                checked={isRewatch}
                onChange={(event) => setIsRewatch(event.target.checked)}
              />
              Rewatch
            </label>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={hasSpoiler}
                onChange={(event) => setHasSpoiler(event.target.checked)}
              />
              Contém spoilers
            </label>
          </div>

          <div className="field">
            <label htmlFor="quick-log-review">Resenha (opcional)</label>
            <textarea
              id="quick-log-review"
              value={review}
              onChange={(event) => setReview(event.target.value)}
              placeholder="O que ficou com você depois dos créditos?"
              maxLength={2000}
            />
          </div>

          {errorMessage && (
            <p className="feedback feedback--error" role="alert">
              {errorMessage}
            </p>
          )}

          <footer className="quick-log__actions">
            <button
              type="button"
              className="button button--secondary"
              onClick={onClose}
            >
              Cancelar
            </button>
            <button type="submit" className="button">
              <Icon name="check" size={17} /> Salvar registro
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}
