import { Barbershop } from "@prisma/client"
import BarbershopItem from "./barbershop-item"

interface BarbershopSearchResultsProps {
  barbershops: Barbershop[]
  label: string
}

const BarbershopSearchResults = ({
  barbershops,
  label,
}: BarbershopSearchResultsProps) => {
  return (
    <>
      <h2 className="text-muted-foreground mt-6 mb-3 text-xs font-bold uppercase">
        {label ? (
          <>Resultados para &quot;{label}&quot;</>
        ) : (
          "Todas as barbearias"
        )}
      </h2>

      {barbershops.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          Nenhuma barbearia encontrada para &quot;{label}&quot;.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {barbershops.map((barbershop) => (
            <BarbershopItem key={barbershop.id} barbershop={barbershop} />
          ))}
        </div>
      )}
    </>
  )
}

export default BarbershopSearchResults
