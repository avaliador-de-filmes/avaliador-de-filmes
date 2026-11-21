export const routePaths = {
  home: '/',
  register: '/register',
  login: '/login',
  explore: '/explore',
  lists: '/lists',
  profile: '/profile',
  adminUsers: '/admin/users',
  adminUserDetails: '/admin/users/:userId',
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

export function getAdminUserDetailsPath(userId) {
  return `/admin/users/${userId}`
}
