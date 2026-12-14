import BarbershopSearchResults from "../../_components/barbershop-search-results"
import Header from "../../_components/header"
import Search from "../../_components/search"
import SearchResultsStatus from "../../_components/search-results-status"
import { searchBarbershops } from "../../_data/search-barbershops"

interface BarbershopPageProps {
  searchParams: Promise<{
    title?: string | string[]
    service?: string | string[]
  }>
}

const normalizeParam = (value?: string | string[]) =>
  (Array.isArray(value) ? value[0] : value)?.trim() ?? ""

const BarbershopPage = async ({ searchParams }: BarbershopPageProps) => {
  const params = await searchParams
  const title = normalizeParam(params.title)
  const service = normalizeParam(params.service)
  const barbershops = await searchBarbershops({ title, service })
  return (
    <div className="mb-4">
      <Header />
      <div className="my-6 px-5">
        <Search defaultValue={title} liveSearchPath="/barbershops" />
        <SearchResultsStatus count={barbershops.length} />
      </div>

      <div className="px-5">
        <BarbershopSearchResults
          barbershops={barbershops}
          label={title || service}
        />
      </div>
    </div>
  )
}

export default BarbershopPage
