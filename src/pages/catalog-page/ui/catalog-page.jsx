import { Link } from 'react-router-dom'
import MediaSearch from '../../../widgets/media-search/ui/media-search'
import CatalogList from '../../../widgets/catalog-list/ui/catalog-list'
import { useAuthSession } from '../../../shared/lib/use-auth-session'
import { routePaths } from '../../../app/routes/paths'
import Icon from '../../../shared/ui/icons'

export default function CatalogPage() {
  const { userId, isLoading, isAuthenticated, error, reload } = useAuthSession()

  return (
    <main className="page-shell catalog-page">
      <div className="catalog-page__topbar">
        <Link
          className="button button--secondary catalog-page__back"
          to={routePaths.profile}
        >
          <Icon name="arrowLeft" size={17} />
          Voltar para o perfil
        </Link>
      </div>

      <header className="page-hero catalog-page__hero">
        <div>
          <p className="eyebrow">Sua biblioteca</p>
          <h1>Meu catálogo</h1>
          <p>
            Busque filmes e séries, salve no catálogo e acompanhe seu histórico
            de visualização.
          </p>
        </div>
        <span className="page-hero__badge">
          <Icon name="bookmark" size={17} />
          Coleção pessoal
        </span>
      </header>

      <MediaSearch compact />

      {isLoading && <p role="status">Carregando sessão...</p>}

      {error && (
        <div className="feedback feedback--error" role="alert">
          <p>
            Não foi possível carregar a sessão:{' '}
            {error.message ?? 'erro desconhecido.'}
          </p>
          <button type="button" className="button button--secondary" onClick={reload}>
            Tentar novamente
          </button>
        </div>
      )}

      {!isLoading && !error && isAuthenticated && <CatalogList userId={userId} />}

      {!isLoading && !error && !isAuthenticated && (
        <p className="feedback">
          Entre para visualizar e salvar mídias no seu catálogo pessoal.
        </p>
      )}
    </main>
  )
}
