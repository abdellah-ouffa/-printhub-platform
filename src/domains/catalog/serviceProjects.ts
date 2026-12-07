export const SERVICE_PROJECTS = [
  { value: 'shop', label: 'Ouvrir ou rénover un commerce' },
  { value: 'event', label: 'Préparer un événement' },
  { value: 'brand', label: 'Lancer une marque' },
  { value: 'promote', label: 'Faire connaître son activité' },
  { value: 'gift', label: 'Offrir et personnaliser' },
] as const

export type ServiceProject = (typeof SERVICE_PROJECTS)[number]['value']
