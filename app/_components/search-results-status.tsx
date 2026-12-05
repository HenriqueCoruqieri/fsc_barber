interface SearchResultsStatusProps {
  count: number | null
}

const getStatusText = (count: number | null) => {
  if (count === null) return ""
  if (count === 0) return "Nenhuma barbearia encontrada"
  if (count === 1) return "1 barbearia encontrada"
  return `${count} barbearias encontradas`
}

const SearchResultsStatus = ({ count }: SearchResultsStatusProps) => {
  return (
    <p role="status" aria-live="polite" className="sr-only">
      {getStatusText(count)}
    </p>
  )
}

export default SearchResultsStatus
