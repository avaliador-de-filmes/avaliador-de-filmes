export default function MediaSourceNotice({
  isLoading = false,
  hasFallback = false,
  onRetry,
}) {
  if (isLoading) {
    return (
      <p className="feedback media-source-notice" role="status">
        Buscando dados atualizados na OMDb...
      </p>
    )
  }

  if (!hasFallback) {
    return null
  }

  return (
    <div
      className="feedback feedback--warning media-source-notice"
      role="status"
    >
      <p>
        Não foi possível atualizar os dados na OMDb. Exibindo informações
        locais enquanto a conexão não volta.
      </p>
      {typeof onRetry === 'function' && (
        <button type="button" className="text-link" onClick={onRetry}>
          Tentar novamente
        </button>
      )}
    </div>
  )
}
