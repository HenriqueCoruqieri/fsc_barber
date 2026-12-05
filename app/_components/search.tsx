"use client"

import { SearchIcon } from "lucide-react"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import { useForm } from "react-hook-form"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"

import { z } from "zod"
import { Form, FormControl, FormField, FormItem } from "./ui/form"

const formSchema = z.object({
  title: z.string().trim().min(1, {
    message: "Digite uma palavra chave para buscar",
  }),
})

interface SearchProps {
  defaultValue?: string
}

const Search = ({ defaultValue }: SearchProps) => {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),

    defaultValues: {
      title: defaultValue ?? "",
    },
  })

  const router = useRouter()

  const handleSubmit = (data: z.infer<typeof formSchema>) => {
    router.push(`/barbershops?title=${encodeURIComponent(data.title)}`)
  }
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="flex gap-2">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem className="w-full">
              <FormControl>
                <Input
                  type="search"
                  aria-label="Buscar barbearias"
                  enterKeyHint="search"
                  placeholder="Faça sua busca"
                  className="[&::-webkit-search-cancel-button]:appearance-none"
                  {...field}
                />
              </FormControl>
            </FormItem>
          )}
        />

        <Button type="submit" aria-label="Buscar">
          <SearchIcon />
        </Button>
      </form>
    </Form>
  )
}

export default Search
