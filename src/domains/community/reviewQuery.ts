import { contentQuery } from '@/domains/publishing/contentQuery'

const MAX_LISTED = 20

export type PublishedReview = { id: number; name: string; rating: number; comment: string }

export const listPublishedReviews = contentQuery(
  async ({ payload }): Promise<PublishedReview[]> => {
    const { docs } = await payload.find({
      collection: 'reviews',
      where: { moderation: { equals: 'approved' } },
      sort: '-createdAt',
      limit: MAX_LISTED,
      depth: 0,
      select: { name: true, rating: true, comment: true },
    })
    return docs.map(({ id, name, rating, comment }) => ({ id, name, rating, comment }))
  },
)
