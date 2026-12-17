import type { ReactNode } from 'react'

type IconName =
  | 'arrow'
  | 'menu'
  | 'close'
  | 'expand'
  | 'previous'
  | 'next'
  | 'upload'
  | 'user'
  | 'star'
  | 'pause'
  | 'play'
  | 'external'
  | 'search'
  | 'calendar'
  | 'check'
  | 'file'

const SHAPES: Record<IconName, { size: number; shape: ReactNode }> = {
  check: { size: 20, shape: <path d="M4.5 10.5 8.5 14.5 15.5 6" /> },
  file: {
    size: 20,
    shape: (
      <path d="M11.5 2.5H5.5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V6.5zM11.5 2.5v4h4" />
    ),
  },
  arrow: { size: 16, shape: <path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" /> },
  menu: { size: 20, shape: <path d="M3 7h14M3 13h14" /> },
  close: { size: 20, shape: <path d="M5 5l10 10M15 5 5 15" /> },
  expand: { size: 20, shape: <path d="M12 3h5v5M8 17H3v-5M17 3l-6 6M3 17l6-6" /> },
  previous: { size: 20, shape: <path d="M12.5 4 6.5 10l6 6" /> },
  next: { size: 20, shape: <path d="M7.5 4l6 6-6 6" /> },
  upload: {
    size: 24,
    shape: <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />,
  },
  user: {
    size: 20,
    shape: (
      <>
        <circle cx="10" cy="7" r="3.3" />
        <path d="M3.8 17c.9-3 3.3-4.6 6.2-4.6s5.3 1.6 6.2 4.6" />
      </>
    ),
  },
  star: {
    size: 24,
    shape: <path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6-4.5-4.2 6.1-.8z" />,
  },
  pause: { size: 20, shape: <path d="M7 4.5v11M13 4.5v11" strokeWidth="2" /> },
  play: { size: 20, shape: <path d="M7 4.5v11l9-5.5z" fill="currentColor" stroke="none" /> },
  external: { size: 16, shape: <path d="M5 11 11 5M6 5h5v5" /> },
  search: {
    size: 20,
    shape: (
      <>
        <circle cx="9" cy="9" r="5.6" />
        <path d="m13.2 13.2 3.8 3.8" />
      </>
    ),
  },
  calendar: {
    size: 20,
    shape: (
      <>
        <rect x="3" y="4.5" width="14" height="12.5" rx="1.5" />
        <path d="M3 8.5h14M7 2.5v4M13 2.5v4" />
      </>
    ),
  },
}

const FILLED_BY_STYLESHEET: IconName[] = ['star']

export function Icon({ name, className }: { name: IconName; className?: string }) {
  const { size, shape } = SHAPES[name]
  const stroke = FILLED_BY_STYLESHEET.includes(name)
    ? {}
    : ({
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.6,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      } as const)
  return (
    <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className={className} {...stroke}>
      {shape}
    </svg>
  )
}
