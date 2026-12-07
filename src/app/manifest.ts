import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PrintHub — Impression et signalétique à Marrakech',
    short_name: 'PrintHub',
    start_url: '/fr',
    display: 'browser',
    background_color: '#f3e7dd',
    theme_color: '#f3e7dd',
    icons: [
      { src: '/icon.png', sizes: '256x256', type: 'image/png' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  }
}
