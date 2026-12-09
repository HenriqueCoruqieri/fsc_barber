import { db } from "../_lib/prisma"

interface SearchBarbershopsParams {
  title?: string
  service?: string
}

export const searchBarbershops = async ({
  title = "",
  service = "",
}: SearchBarbershopsParams) => {
  const filters = [
    ...(title
      ? [
          {
            name: {
              contains: title,
              mode: "insensitive" as const,
            },
          },
        ]
      : []),
    ...(service
      ? [
          {
            services: {
              some: {
                active: true,
                name: {
                  contains: service,
                  mode: "insensitive" as const,
                },
              },
            },
          },
        ]
      : []),
  ]

  return db.barbershop.findMany({
    where: filters.length ? { OR: filters } : undefined,
  })
}
