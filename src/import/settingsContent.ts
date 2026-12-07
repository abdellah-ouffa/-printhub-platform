import type { BusinessView } from '@/domains/content/settingsQuery'

const TEMPORARY_SOCIAL_LINKS: BusinessView['socialLinks'] = [
  { network: 'facebook', url: 'https://www.facebook.com/' },
  { network: 'instagram', url: 'https://www.instagram.com/' },
  { network: 'youtube', url: 'https://www.youtube.com/' },
]

export const SETTINGS = {
  shared: {
    email: 'bureau.printhub@gmail.com',
    phones: [
      { number: '+212 6 64 12 40 55' },
      { number: '+212 6 64 31 24 41' },
      { number: '+212 525 43 15 15' },
    ],
    latitude: 31.6727399,
    longitude: -8.0194322,
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=31.6727399%2C-8.0194322',
    placeUrl:
      'https://www.google.com/maps/place/Print+Hub/@31.6727399,-8.0220071,17z/data=!3m1!4b1!4m6!3m5!1s0xdafed50301ee8c7:0x4bb2960c811b1b6a!8m2!3d31.6727399!4d-8.0194322!16s%2Fg%2F11jyk33ksc',
    socialLinks: TEMPORARY_SOCIAL_LINKS,
  },
  localized: {
    fr: {
      tagline: 'Impression, enseignes et signalétique à Marrakech.',
      address: 'Mag lot n 581, Hay Charaf\nMarrakech, Maroc',
    },
    ar: {
      tagline: 'طباعة ولافتات وتشوير في مراكش.',
      address: 'محل رقم 581، حي الشرف\nمراكش، المغرب',
    },
    en: {
      tagline: 'Printing, signs and signage in Marrakech.',
      address: 'Mag lot n 581, Hay Charaf\nMarrakech, Morocco',
    },
  },
  phoneLabels: {
    fr: ['Mobile 1', 'Mobile 2', 'Téléphone'],
    ar: ['المحمول 1', 'المحمول 2', 'الهاتف'],
    en: ['Mobile 1', 'Mobile 2', 'Telephone'],
  },
}
