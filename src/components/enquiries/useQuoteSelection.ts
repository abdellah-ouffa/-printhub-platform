import { useState } from 'react'

export type QuoteOption = {
  id: number
  title: string
  serviceId: number | null
  presentations: { id: number; label: string }[]
}

type SelectionOptions = {
  services: { id: number }[]
  categories: QuoteOption[]
  initialCategory: number | null
  initialImage: number | null
  preselectService: boolean
}

export function useQuoteSelection({
  services,
  categories,
  initialCategory,
  initialImage,
  preselectService,
}: SelectionOptions) {
  const initial = categories.find((option) => option.id === initialCategory)
  const defaultService = preselectService ? (services[0]?.id ?? null) : null
  const [service, setService] = useState(initial?.serviceId ?? defaultService)
  const [categoryId, setCategoryId] = useState(initial?.id ?? null)
  const [imageId, setImageId] = useState(initialImage)

  const category = categories.find((option) => option.id === categoryId)
  const image = category?.presentations.find((option) => option.id === imageId)

  const chooseCategory = (value: string) => {
    const option = categories.find((entry) => String(entry.id) === value)
    setCategoryId(option?.id ?? null)
    setImageId(null)
    if (option?.serviceId) setService(option.serviceId)
  }

  return { service, setService, category, image, chooseCategory }
}
