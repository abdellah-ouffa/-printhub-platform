export const MENU_ICONS = [
  { value: 'promo', label: 'Promotion' },
  { value: 'card', label: 'Carte de visite' },
  { value: 'leaflet', label: 'Dépliant' },
  { value: 'book', label: 'Catalogue' },
  { value: 'letter', label: 'Papeterie' },
  { value: 'box', label: 'Boîte' },
  { value: 'sticker', label: 'Étiquette' },
  { value: 'poster', label: 'Affiche' },
  { value: 'rollup', label: 'Roll-up' },
  { value: 'flag', label: 'Drapeau' },
  { value: 'panel', label: 'Panneau rigide' },
  { value: 'car', label: 'Véhicule' },
  { value: 'window', label: 'Vitrine' },
  { value: 'photo', label: 'Photo' },
  { value: 'gift', label: 'Cadeau' },
  { value: 'shirt', label: 'T-shirt' },
  { value: 'bag', label: 'Sac' },
  { value: 'cup', label: 'Tasse' },
  { value: 'sign', label: 'Signalétique' },
  { value: 'star', label: 'Étoile' },
] as const

export type MenuIconName = (typeof MENU_ICONS)[number]['value']
