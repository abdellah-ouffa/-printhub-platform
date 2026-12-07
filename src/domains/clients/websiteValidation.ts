export function isSecureWebsite(value: string): boolean {
  return URL.canParse(value) && new URL(value).protocol === 'https:'
}

export function validateWebsite(value: string | null | undefined): true | string {
  return !value || isSecureWebsite(value) || 'Indiquez une adresse commençant par https://'
}
