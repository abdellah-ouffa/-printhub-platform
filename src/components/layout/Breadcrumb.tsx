import Link from 'next/link'
import { breadcrumbList } from '@/domains/seo/structuredData'
import { StructuredData } from '../seo/StructuredData'

type Crumb = { label: string; href?: string }

export function Breadcrumb({ label, crumbs }: { label: string; crumbs: Crumb[] }) {
  return (
    <nav className="crumbs" aria-label={label}>
      <StructuredData data={breadcrumbList(crumbs)} />
      <ol>
        {crumbs.map((crumb) => (
          <li key={crumb.label} aria-current={crumb.href ? undefined : 'page'}>
            {crumb.href ? <Link href={crumb.href}>{crumb.label}</Link> : crumb.label}
          </li>
        ))}
      </ol>
    </nav>
  )
}
