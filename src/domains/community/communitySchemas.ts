import { z } from 'zod'
import { LOCALES } from '@/config/locales'

export const newsletterSchema = z.object({
  email: z.email().max(160).toLowerCase(),
  consent: z.literal(true),
  locale: z.enum(LOCALES),
})

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  name: z.string().trim().min(2).max(120),
  comment: z.string().trim().min(20).max(800),
  publicationConsent: z.literal(true),
  locale: z.enum(LOCALES),
})
