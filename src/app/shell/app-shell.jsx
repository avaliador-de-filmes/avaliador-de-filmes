import { useEffect, useState } from 'react'
import {
  Link,
  NavLink,
  Outlet,
  ScrollRestoration,
} from 'react-router-dom'
import { routePaths } from '../routes/paths'
import QuickSearch from '../../features/quick-search/ui/quick-search'
import QuickLogModal from '../../features/quick-log/ui/quick-log-modal'
import { useAuthSession } from '../../shared/lib/use-auth-session'
import Icon from '../../shared/ui/icons'

const PRIMARY_NAV = [
  { to: routePaths.home, label: 'Feed', icon: 'home', end: true },
  { to: routePaths.explore, label: 'Explorar', icon: 'compass' },
  { to: routePaths.lists, label: 'Listas', icon: 'list' },
  { to: routePaths.profile, label: 'Perfil', icon: 'user' },
]

function getInitials(name) {
  const parts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (parts.length === 0) {
    return 'CD'
  }

  return parts
    .slice(0, 2)
    .map((part) => part.slice(0, 1).toUpperCase())
    .join('')
}

export default function AppShell() {
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isQuickLogOpen, setIsQuickLogOpen] = useState(false)
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false)
  const [toast, setToast] = useState('')
  const { user } = useAuthSession()

  const displayName = user?.displayName ?? 'Usuário Teste'
  const initials = getInitials(displayName)

  useEffect(() => {
    function handleShortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setIsSearchOpen((current) => !current)
      }
    }

    document.addEventListener('keydown', handleShortcut)
    return () => document.removeEventListener('keydown', handleShortcut)
  }, [])

  useEffect(() => {
    if (!toast) {
      return undefined
    }

    const timeout = window.setTimeout(() => setToast(''), 5000)
    return () => window.clearTimeout(timeout)
  }, [toast])

  function openQuickLog() {
    setIsSearchOpen(false)
    setIsQuickLogOpen(true)
  }

  return (
    <>
      <ScrollRestoration />
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>

      <header className="topbar">
        <div className="topbar__inner">
          <Link
            className="brand"
            to={routePaths.home}
            aria-label="CineDeck — início"
          >
            <span className="brand__mark" aria-hidden="true">
              <img
                className="brand__mark-image"
                src="/cinedeck-mark.svg"
                alt=""
                loading="eager"
              />
            </span>
            <span className="brand__name">CineDeck</span>
          </Link>

          <nav className="topnav" aria-label="Navegação principal">
            {PRIMARY_NAV.slice(0, 3).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `topnav__link${isActive ? ' is-active' : ''}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            className="topbar__search"
            onClick={() => setIsSearchOpen(true)}
            aria-label="Abrir busca rápida (Ctrl K)"
          >
            <Icon name="search" size={18} />
            <span>Buscar filmes, séries...</span>
            <kbd>Ctrl K</kbd>
          </button>

          <button type="button" className="button topbar__log" onClick={openQuickLog}>
            <Icon name="plus" size={17} />
            <span>Log</span>
          </button>

          <div className={`profile-menu${isProfileMenuOpen ? ' is-open' : ''}`}>
            <button
              type="button"
              className="avatar profile-menu__trigger"
              aria-label={`Menu de ${displayName}`}
              aria-expanded={isProfileMenuOpen}
              onClick={() => setIsProfileMenuOpen((current) => !current)}
            >
              {initials}
            </button>
            <div className="profile-menu__panel">
              <p className="profile-menu__name">{displayName}</p>
              <p className="profile-menu__handle">Sessão simulada</p>
              <Link to={routePaths.profile}>Meu perfil</Link>
              <Link to={routePaths.catalog}>Meu catálogo</Link>
            </div>
          </div>
        </div>
      </header>

      <div id="conteudo" className="app-content">
        <Outlet context={{ openQuickLog }} />
      </div>

      <nav className="bottom-tabs" aria-label="Navegação móvel">
        {PRIMARY_NAV.slice(0, 2).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `bottom-tabs__link${isActive ? ' is-active' : ''}`
            }
          >
            <Icon name={item.icon} size={21} />
            <span>{item.label}</span>
          </NavLink>
        ))}

        <button
          type="button"
          className="bottom-tabs__log"
          onClick={openQuickLog}
          aria-label="Registrar mídia assistida"
        >
          <Icon name="plus" size={24} />
        </button>

        {PRIMARY_NAV.slice(2).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `bottom-tabs__link${isActive ? ' is-active' : ''}`
            }
          >
            <Icon name={item.icon} size={21} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {isSearchOpen && <QuickSearch onClose={() => setIsSearchOpen(false)} />}

      {isQuickLogOpen && (
        <QuickLogModal
          onClose={() => setIsQuickLogOpen(false)}
          onSaved={setToast}
        />
      )}

      {toast && (
        <div className="toast" role="status">
          <Icon name="check" size={18} />
          <span>{toast}</span>
          <button
            type="button"
            className="icon-button"
            onClick={() => setToast('')}
            aria-label="Fechar aviso"
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
    </>
  )
}
