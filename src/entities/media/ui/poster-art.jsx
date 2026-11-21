import { useState } from 'react'

export default function PosterArt({
  src,
  title,
  year,
  accent = '#BB2649',
  className = '',
  alt,
  loading = 'lazy',
}) {
  const [failedSrc, setFailedSrc] = useState(null)
  const hasImage = Boolean(src) && failedSrc !== src
  const accessibleLabel = alt ?? `Capa de ${title ?? 'mídia'}`

  return (
    <div
      className={`poster-art ${className}`.trim()}
      style={{ '--poster-accent': accent }}
    >
      {hasImage ? (
        <img
          className="poster-art__image"
          src={src}
          alt={accessibleLabel}
          loading={loading}
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <div className="poster-art__fallback" role="img" aria-label={accessibleLabel}>
          <span className="poster-art__glow" aria-hidden="true" />
          <span className="poster-art__initial" aria-hidden="true">
            {(title ?? '?').slice(0, 1)}
          </span>
          <span className="poster-art__title" aria-hidden="true">
            {title}
          </span>
          {year && (
            <span className="poster-art__year" aria-hidden="true">
              {year}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
