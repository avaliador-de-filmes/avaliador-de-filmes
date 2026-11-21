import { Suspense } from 'react'
import {
  Navigate,
  createBrowserRouter,
  Link,
  useRouteError,
} from 'react-router-dom'
import AppShell from '../shell/app-shell'
import CatalogPage from '../../pages/catalog-page/ui/catalog-page'
import ExplorePage from '../../pages/explore-page/ui/explore-page'
import HomePage from '../../pages/home-page/ui/home-page'
import LoginPage from '../../pages/login-page/ui/login-page'
import ListsPage from '../../pages/lists-page/ui/lists-page'
import MediaDetailsPage from '../../pages/media-details-page/ui/media-details-page'
import ProfilePage from '../../pages/profile-page/ui/profile-page'
import PublicMediaPage from '../../pages/public-media-page/ui/public-media-page'
import RegisterPage from '../../pages/register-page/ui/register-page'
import UserManagementPage from '../../pages/user-management-page/ui/user-management-page'
import { canReadAdminUsers } from '../../entities/user/model/user-permissions'
import { useAuthSession } from '../../shared/lib/use-auth-session'
import { routePaths } from './paths'

function RouteLoadingFallback() {
  return (
    <main className="page-shell">
      <p role="status">Carregando página...</p>
    </main>
  )
}

function NotFoundPage() {
  return (
    <main className="page-shell">
      <div className="empty-state">
        <p className="eyebrow">404</p>
        <h1>Página não encontrada</h1>
        <p>A rota informada não existe.</p>
        <p>
          <Link className="button" to={routePaths.home}>
            Voltar para o início
          </Link>
        </p>
      </div>
    </main>
  )
}

function RouteErrorBoundary() {
  const error = useRouteError()
  const message =
    error instanceof Error
      ? error.message
      : 'Ocorreu um erro inesperado ao carregar esta página.'

  return (
    <main className="page-shell" role="alert">
      <div className="empty-state">
        <h1>Não foi possível carregar esta página.</h1>
        <p>{message}</p>
        <Link className="button" to={routePaths.home}>
          Ir para o feed
        </Link>
      </div>
    </main>
  )
}

function withPageBoundary(element) {
  return <Suspense fallback={<RouteLoadingFallback />}>{element}</Suspense>
}

function RequireAuthenticatedRoute({ children }) {
  const { isLoading, isAuthenticated } = useAuthSession()

  if (isLoading) {
    return <RouteLoadingFallback />
  }

  if (!isAuthenticated) {
    return <Navigate to={routePaths.login} replace />
  }

  return children
}

function RequireOperatorRoute({ children }) {
  const { isLoading, isAuthenticated, user, userId } = useAuthSession()

  if (isLoading) {
    return <RouteLoadingFallback />
  }

  if (!isAuthenticated) {
    return <Navigate to={routePaths.login} replace />
  }

  if (!canReadAdminUsers({ session: { isAuthenticated, user, userId } })) {
    return <Navigate to={routePaths.profile} replace />
  }

  return children
}

const routeRegistry = [
  {
    index: true,
    element: <HomePage />,
  },
  {
    path: routePaths.register,
    element: <RegisterPage />,
  },
  {
    path: routePaths.login,
    element: <LoginPage />,
  },
  {
    path: routePaths.explore,
    element: <ExplorePage />,
  },
  {
    path: routePaths.lists,
    element: <ListsPage />,
  },
  {
    path: routePaths.profile,
    element: (
      <RequireAuthenticatedRoute>
        <ProfilePage />
      </RequireAuthenticatedRoute>
    ),
  },
  {
    path: routePaths.adminUsers,
    element: (
      <RequireOperatorRoute>
        <UserManagementPage />
      </RequireOperatorRoute>
    ),
  },
  {
    path: routePaths.adminUserDetails,
    element: (
      <RequireOperatorRoute>
        <UserManagementPage />
      </RequireOperatorRoute>
    ),
  },
  {
    path: routePaths.catalog,
    element: <CatalogPage />,
  },
  {
    path: routePaths.mediaDetails,
    element: <MediaDetailsPage />,
  },
  {
    path: routePaths.publicMedia,
    element: <PublicMediaPage />,
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]

export const appRouter = createBrowserRouter([
  {
    element: <AppShell />,
    errorElement: <RouteErrorBoundary />,
    children: routeRegistry.map((route) => ({
      ...route,
      element: withPageBoundary(route.element),
    })),
  },
])
