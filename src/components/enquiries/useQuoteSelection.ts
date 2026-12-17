import { useState } from 'react'

export type QuoteService = {
  id: number
  title: string
  summary?: string
  thumbnail?: string | null
}

export type QuotePresentation = { id: number; label: string; thumbnail: string }

export type QuoteOption = {
  id: number
  title: string
  serviceId: number | null
  thumbnail: string | null
  presentations: QuotePresentation[]
}

export type SelectionChange =
  { kind: 'product-removed'; product: string; service: string } | { kind: 'image-removed' }

type SelectionOptions = {
  services: QuoteService[]
  categories: QuoteOption[]
  initialService: number | null
  initialCategory: number | null
  initialImage: number | null
}

export const fitsService = (option: QuoteOption, service: number | null): boolean =>
  service === null || option.serviceId === null || option.serviceId === service

export function useQuoteSelection({
  services,
  categories,
  initialService,
  initialCategory,
  initialImage,
}: SelectionOptions) {
  const initial = categories.find((option) => option.id === initialCategory)
  const linkedService = services.some((entry) => entry.id === initialService)
    ? initialService
    : null
  const [service, setService] = useState<number | null>(initial?.serviceId ?? linkedService)
  const [categoryId, setCategoryId] = useState(initial?.id ?? null)
  const [imageId, setImageId] = useState(initial ? initialImage : null)
  const [unsure, setUnsure] = useState(false)
  const [change, setChange] = useState<SelectionChange | null>(null)

  const category = categories.find((option) => option.id === categoryId)
  const image = category?.presentations.find((option) => option.id === imageId)
  const products = categories.filter((option) => fitsService(option, service))

  const chooseService = (next: number | null) => {
    setService(next)
    setUnsure(next === null)
    if (category && !fitsService(category, next)) {
      setCategoryId(null)
      setImageId(null)
      const title = services.find((entry) => entry.id === next)?.title ?? ''
      setChange({ kind: 'product-removed', product: category.title, service: title })
      return
    }
    setChange(null)
  }

  const chooseCategory = (next: number | null) => {
    const option = categories.find((entry) => entry.id === next)
    setCategoryId(option?.id ?? null)
    setImageId(null)
    setChange(null)
    if (!option?.serviceId) return
    setService(option.serviceId)
    setUnsure(false)
  }

  const removeImage = () => {
    setImageId(null)
    setChange({ kind: 'image-removed' })
  }

  return {
    service,
    unsure,
    category,
    image,
    products,
    change,
    chooseService,
    chooseCategory,
    removeImage,
  }
}
