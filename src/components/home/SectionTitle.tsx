import type { Heading } from '@/domains/content/homepageQuery'

export function SectionTitle({ heading }: { heading: Heading }) {
  return (
    <>
      {heading.title} {heading.accent && <em>{heading.accent}</em>} {heading.titleEnd}
    </>
  )
}
