export const routePaths = {
  home: '/',
  explore: '/explore',
  lists: '/lists',
  profile: '/profile',
  catalog: '/catalog',
  mediaDetails: '/media/:mediaId',
  publicMedia: '/public/media/:mediaId',
}

export function getMediaPath(mediaId) {
  return `/media/${mediaId}`
}

export function getPublicMediaPath(mediaId) {
  return `/public/media/${mediaId}`
}
