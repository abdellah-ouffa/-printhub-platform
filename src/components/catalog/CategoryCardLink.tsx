import Link from 'next/link'
import type { Locale } from '@/config/locales'
import { sitePath } from '@/config/routes'
import type { CategoryCard } from '@/domains/catalog/queries'
import { messagesFor } from '@/messages'
import { fill } from '@/messages/fill'
import { Icon } from '../Icon'
import { MotionFrame } from '../MotionFrame'
import { Picture } from '../Picture'

type CategoryCardLinkProps = {
  category: CategoryCard
  locale: Locale
  sizes: string
  description?: string
  headingLevel?: 'h2' | 'h3'
  priority?: boolean
}

export function CategoryCardLink({
  category,
  locale,
  sizes,
  description,
  headingLevel: Heading = 'h3',
  priority = false,
}: CategoryCardLinkProps) {
  const { catalogue, common } = messagesFor(locale)
  const count = category.presentations.length
  return (
    <Link className="cat-card" href={sitePath(locale, 'catalogue', category.slug)}>
      <MotionFrame className="cat-card__img" region=".cat-card" badge={common.view}>
        {category.cover && <Picture image={category.cover} sizes={sizes} priority={priority} />}
      </MotionFrame>
      <span className="cat-card__body">
        <Heading className="cat-card__title">{category.title}</Heading>
        {description && <span className="cat-card__desc">{description}</span>}
        <span className="cat-card__foot">
          <span className="cat-card__count">
            {count === 1 ? catalogue.one : fill(catalogue.many, { count })}
          </span>
          <span className="card-go">
            <Icon name="arrow" />
          </span>
        </span>
      </span>
    </Link>
  )
}
