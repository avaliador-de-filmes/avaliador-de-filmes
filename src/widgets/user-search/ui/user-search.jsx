import { useEffect, useState } from 'react'

export default function UserSearch({
  initialTerm = '',
  isLoading = false,
  resultCount = null,
  onSearch,
}) {
  const [term, setTerm] = useState(initialTerm)

  useEffect(() => {
    setTerm(initialTerm)
  }, [initialTerm])

  function handleSubmit(event) {
    event.preventDefault()

    if (typeof onSearch === 'function') {
      onSearch(term)
    }
  }

  const hasCount = Number.isInteger(resultCount)

  return (
    <section className="content-section" aria-labelledby="user-search-title">
      <header className="section-heading">
        <div>
          <p className="eyebrow">Consulta administrativa</p>
          <h2 id="user-search-title">Buscar usuários</h2>
        </div>
      </header>

      <form className="user-search__form" role="search" onSubmit={handleSubmit}>
        <div className="field field--grow">
          <label htmlFor="admin-user-search-input">Nome, identificador ou e-mail</label>
          <input
            id="admin-user-search-input"
            type="search"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Ex.: cinefilo"
            autoComplete="off"
          />
        </div>
        <button type="submit" className="button" disabled={isLoading}>
          {isLoading ? 'Buscando...' : 'Buscar'}
        </button>
      </form>

      <p aria-live="polite">
        {hasCount ? `${resultCount} resultado(s) encontrado(s).` : ' '}
      </p>
    </section>
  )
}

