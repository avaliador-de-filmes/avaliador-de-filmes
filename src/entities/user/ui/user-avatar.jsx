function getInitials(name) {
  return String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.slice(0, 1).toUpperCase())
    .join('')
}

export default function UserAvatar({ user, size = 'md' }) {
  const displayName = user?.displayName ?? 'Usuário'
  const avatarUrl = typeof user?.avatarUrl === 'string' ? user.avatarUrl.trim() : ''
  const initials = getInitials(displayName) || 'U'
  const className = size === 'lg' ? 'avatar avatar--xl' : 'avatar'

  if (avatarUrl) {
    return (
      <img
        className={className}
        src={avatarUrl}
        alt={`Avatar de ${displayName}`}
        loading="lazy"
      />
    )
  }

  return (
    <span className={className} aria-label={`Avatar de ${displayName}`}>
      {initials}
    </span>
  )
}

