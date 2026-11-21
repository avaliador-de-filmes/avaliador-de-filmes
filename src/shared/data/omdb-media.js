import { omdbClient as defaultOmdbClient } from '../api/omdb/client'
import { DEMO_MEDIA } from './demo-content'

const MAX_CONCURRENT_REQUESTS = 3

const fallbackById = new Map(
  DEMO_MEDIA.map((media) => [media.id, createFallbackMedia(media)]),
)

const mediaCache = new Map()
const pendingRequests = new Map()
const requestQueue = []

let activeRequests = 0

function createFallbackMedia(demoMedia) {
  const imdbRating =
    typeof demoMedia.score === 'number'
      ? Math.round(demoMedia.score * 2 * 10) / 10
      : null

  return Object.freeze({
    id: demoMedia.id,
    title: demoMedia.title,
    year: demoMedia.year,
    type: demoMedia.type,
    posterUrl: null,
    plot: null,
    genres: demoMedia.genre ? [demoMedia.genre] : [],
    imdbRating,
    score: demoMedia.score,
    accent: demoMedia.accent,
    genre: demoMedia.genre ?? null,
    isFallback: true,
  })
}

export function getFallbackMedia(imdbId) {
  return fallbackById.get(imdbId) ?? null
}

function deriveScore(imdbRating, fallbackScore) {
  if (typeof imdbRating === 'number' && Number.isFinite(imdbRating)) {
    return Math.round((imdbRating / 2) * 10) / 10
  }

  return fallbackScore
}

function mergeMedia(detail, fallback) {
  const genres =
    Array.isArray(detail.genres) && detail.genres.length > 0
      ? detail.genres
      : fallback.genres

  return {
    id: detail.id,
    title: detail.title,
    year: detail.year,
    type: detail.type,
    posterUrl: detail.posterUrl ?? fallback.posterUrl,
    plot: detail.plot ?? fallback.plot,
    genres,
    imdbRating:
      typeof detail.imdbRating === 'number'
        ? detail.imdbRating
        : fallback.imdbRating,
    score: deriveScore(detail.imdbRating, fallback.score),
    accent: fallback.accent,
    genre: genres[0] ?? fallback.genre,
    isFallback: false,
  }
}

function enqueue(task) {
  return new Promise((resolve, reject) => {
    requestQueue.push({ task, resolve, reject })
    drainQueue()
  })
}

function drainQueue() {
  while (activeRequests < MAX_CONCURRENT_REQUESTS && requestQueue.length > 0) {
    const entry = requestQueue.shift()
    activeRequests += 1

    Promise.resolve()
      .then(entry.task)
      .then(entry.resolve, entry.reject)
      .finally(() => {
        activeRequests -= 1
        drainQueue()
      })
  }
}

export async function loadOmdbMedia(imdbId, options = {}) {
  const fallback = getFallbackMedia(imdbId)

  if (!fallback) {
    return {
      media: null,
      failed: true,
      error: new Error(`Mídia desconhecida: ${imdbId}`),
    }
  }

  if (!options.force && mediaCache.has(imdbId)) {
    return { media: mediaCache.get(imdbId), failed: false, error: null }
  }

  if (pendingRequests.has(imdbId)) {
    return pendingRequests.get(imdbId)
  }

  const client = options.client ?? defaultOmdbClient

  const request = enqueue(() => client.getMediaDetails({ imdbId }))
    .then((detail) => {
      const media = mergeMedia(detail, fallback)
      mediaCache.set(imdbId, media)
      return { media, failed: false, error: null }
    })
    .catch((error) => ({
      media: { ...fallback, isFallback: true },
      failed: true,
      error,
    }))
    .finally(() => {
      pendingRequests.delete(imdbId)
    })

  pendingRequests.set(imdbId, request)

  return request
}

export async function loadOmdbMediaBatch(ids, options = {}) {
  const uniqueIds = [...new Set((ids ?? []).filter(Boolean))]
  const results = await Promise.all(
    uniqueIds.map((imdbId) => loadOmdbMedia(imdbId, options)),
  )

  const mediaById = {}
  const failedIds = []
  let firstError = null

  results.forEach((result, index) => {
    if (result.media) {
      mediaById[uniqueIds[index]] = result.media
    }

    if (result.failed) {
      failedIds.push(uniqueIds[index])
      firstError ??= result.error
    }
  })

  return {
    mediaById,
    failedIds,
    error: firstError,
    hasFallback: failedIds.length > 0,
  }
}

export function clearOmdbMediaCache() {
  mediaCache.clear()
  pendingRequests.clear()
}
