export const HOMEPAGE_SECTIONS = [
  'campaigns',
  'services',
  'catalogue',
  'offers',
  'clients',
  'method',
  'news',
  'quote',
  'contact',
] as const

export type HomepageSection = (typeof HOMEPAGE_SECTIONS)[number]
