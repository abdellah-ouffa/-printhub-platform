import type { BusinessView } from '@/domains/content/settingsQuery'

export type SocialLink = BusinessView['socialLinks'][number]

export function SocialIcon({ network }: { network: SocialLink['network'] }) {
  const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7 }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {network === 'facebook' && (
        <path
          d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4V10.5H8v3h2.5V21z"
          fill="currentColor"
        />
      )}
      {network === 'instagram' && (
        <>
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" {...line} />
          <circle cx="12" cy="12" r="4" {...line} />
          <circle cx="17.2" cy="6.8" r="1.15" fill="currentColor" />
        </>
      )}
      {network === 'youtube' && (
        <>
          <rect x="2.5" y="5.5" width="19" height="13" rx="4" {...line} />
          <path d="M10.2 9.2v5.6l4.8-2.8z" fill="currentColor" />
        </>
      )}
    </svg>
  )
}
