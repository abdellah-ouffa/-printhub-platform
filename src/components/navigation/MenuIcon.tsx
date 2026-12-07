import type { MenuIconName } from '@/domains/navigation/menuIcons'

const PATHS: Record<MenuIconName, string> = {
  promo:
    'M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8a1.4 1.4 0 0 1 0 2l-7 7a1.4 1.4 0 0 1-2 0zM7.8 7.8h.01M10 14.5l4.5-4.5',
  card: 'M4 5.5h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1zM6.5 9.5h4v4h-4zM14 10h4M14 13h4M6.5 16h11.5',
  leaflet: 'M3 5.5l6-2 6 2 6-2v15l-6 2-6-2-6 2zM9 3.5v15M15 5.5v15',
  book: 'M12 6.5C10 5 7 4.5 3.5 4.5V18c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2V4.5C17 4.5 14 5 12 6.5zM12 6.5V20',
  letter: 'M3.5 9.5 12 15l8.5-5.5M5 10.4V4h14v6.4M3.5 9.5V20h17V9.5M8.5 7.5h7',
  box: 'M12 3l8.5 4.5v9L12 21l-8.5-4.5v-9zM3.5 7.5 12 12l8.5-4.5M12 12v9M7.8 5.3l8.5 4.5',
  sticker: 'M20.5 12a8.5 8.5 0 1 0-8.5 8.5zM12 20.5c0-5 3.5-8.5 8.5-8.5',
  poster: 'M4.5 3.5h15v17h-15zM4.5 16l4.5-5 4 4.5 2.5-2.5 4 4M15.5 8h.01',
  rollup: 'M7 3.5h10v15H7zM5 18.5h14v2H5zM9.5 7.5h5M9.5 10.5h5',
  flag: 'M6 21V3M6 4c5-2 8 2 13 0v9.5c-5 2-8-2-13 0',
  panel:
    'M3.5 4.5h17v11h-17zM8 15.5V20M16 15.5V20M6 20h4M14 20h4M6.5 7.5h.01M17.5 7.5h.01M6.5 12.5h.01M17.5 12.5h.01',
  car: 'M4 11.5l2-5a1.5 1.5 0 0 1 1.4-1h9.2a1.5 1.5 0 0 1 1.4 1l2 5M3 11.5h18v6H3zM5 17.5V20h2.5v-2.5M16.5 17.5V20H19v-2.5M6.5 14.5h1.5M16 14.5h1.5',
  window:
    'M4 10v10.5h16V10M3 8l2-4.5h14L21 8c0 3-4.5 3-4.5 0 0 3-4.5 3-4.5 0 0 3-4.5 3-4.5 0C7.5 11 3 11 3 8zM7 14h10v6.5',
  photo: 'M3 7.5h4l1.5-2.5h7L17 7.5h4v12H3zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  gift: 'M3.5 8h17v4h-17zM5 12v8.5h14V12M12 8v12.5M12 8C10 8 7 7 7 5s4-2.5 5 3c1-5.5 5-5 5-3s-3 3-5 3z',
  shirt: 'M8.5 3.5 3 6.5l2 4.5 2-1v10.5h10V10l2 1 2-4.5-5.5-3c-1 2.7-6 2.7-7 0z',
  bag: 'M5 8h14l1 12.5H4zM8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5',
  cup: 'M4.5 5h12v11a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3zM16.5 8h1.5a2.5 2.5 0 0 1 0 6.5h-1.5',
  sign: 'M12 3v18M9 21h6M5 5h12l3 2.5L17 10H5zM19 12H7.5L5 14.2l2.5 2.3H19z',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z',
}

export function MenuIcon({ name }: { name: MenuIconName | null }) {
  if (!name) return null
  return (
    <svg
      className="menu-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
