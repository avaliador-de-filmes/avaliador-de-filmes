import { useCallback, useEffect, useMemo, useState } from 'react'
import { getFallbackMedia, loadOmdbMediaBatch } from '../data/omdb-media'

function toIdList(ids) {
  return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string' && id) : []
}

function buildInitialMediaById(ids) {
  const mediaById = {}

  for (const id of ids) {
    const fallback = getFallbackMedia(id)

    if (fallback) {
      mediaById[id] = fallback
    }
  }

  return mediaById
}

export function useOmdbMedia(ids, options = {}) {
  const { client, enabled = true } = options
  const idsKey = toIdList(ids).join('|')
  const normalizedIds = useMemo(
    () => [...new Set(idsKey ? idsKey.split('|') : [])],
    [idsKey],
  )
  const [reloadToken, setReloadToken] = useState(0)
  const [state, setState] = useState(() => ({
    mediaById: buildInitialMediaById(normalizedIds),
    failedIds: [],
    error: null,
    isLoading: enabled && normalizedIds.length > 0,
  }))

  useEffect(() => {
    if (!enabled || normalizedIds.length === 0) {
      return undefined
    }

    let active = true

    loadOmdbMediaBatch(normalizedIds, { client }).then((result) => {
      if (!active) {
        return
      }

      setState((current) => ({
        mediaById: {
          ...buildInitialMediaById(normalizedIds),
          ...current.mediaById,
          ...result.mediaById,
        },
        failedIds: result.failedIds,
        error: result.error,
        isLoading: false,
      }))
    })

    return () => {
      active = false
    }
  }, [normalizedIds, enabled, client, reloadToken])

  const reload = useCallback(() => {
    setState((current) => ({ ...current, isLoading: true }))
    setReloadToken((token) => token + 1)
  }, [])

  const mediaList = useMemo(
    () => normalizedIds.map((id) => state.mediaById[id]).filter(Boolean),
    [normalizedIds, state.mediaById],
  )

  return {
    mediaById: state.mediaById,
    mediaList,
    isLoading: state.isLoading,
    failedIds: state.failedIds,
    error: state.error,
    hasFallback: state.failedIds.length > 0,
    reload,
  }
}

export default useOmdbMedia
