"use client"

import { Loader2Icon, SearchIcon } from "lucide-react"
import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import useDebouncedCallback from "../_hooks/use-debounced-callback"

const SEARCH_DEBOUNCE_MS = 300

interface SearchProps {
  defaultValue?: string
  liveSearchPath?: "/" | "/barbershops"
}

const Search = ({ defaultValue = "", liveSearchPath }: SearchProps) => {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [value, setValue] = useState(defaultValue)
  const [appliedValue, setAppliedValue] = useState(defaultValue)

  const applyLiveSearch = (term: string) => {
    const title = term.trim()
    if (!liveSearchPath || title === appliedValue) return
    setAppliedValue(title)
    startTransition(() => {
      router.replace(
        title
          ? `${liveSearchPath}?${new URLSearchParams({ title })}`
          : liveSearchPath,
        { scroll: false },
      )
    })
  }

  const { schedule, cancel, cleanupRef } = useDebouncedCallback(
    applyLiveSearch,
    { delay: SEARCH_DEBOUNCE_MS },
  )

  if (!isPending && defaultValue !== appliedValue) {
    cancel()
    setValue(defaultValue)
    setAppliedValue(defaultValue)
  }

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setValue(event.target.value)
    if (liveSearchPath) schedule(event.target.value)
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    cancel()
    if (liveSearchPath === "/barbershops") {
      applyLiveSearch(value)
      return
    }
    const title = value.trim()
    if (!title) return
    setAppliedValue(title)
    startTransition(() => {
      router.push(`/barbershops?${new URLSearchParams({ title })}`)
    })
  }

  return (
    <form
      ref={cleanupRef}
      onSubmit={handleSubmit}
      aria-busy={isPending}
      className="flex gap-2"
    >
      <Input
        type="search"
        aria-label="Buscar barbearias"
        enterKeyHint="search"
        placeholder="Faça sua busca"
        className="w-full [&::-webkit-search-cancel-button]:appearance-none"
        value={value}
        onChange={handleChange}
      />

      {isPending ? (
        <Button type="submit" aria-label="Buscando" aria-busy="true">
          <Loader2Icon className="animate-spin motion-reduce:animate-none" />
        </Button>
      ) : (
        <Button type="submit" aria-label="Buscar">
          <SearchIcon />
        </Button>
      )}
    </form>
  )
}

export default Search
