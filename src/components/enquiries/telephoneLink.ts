export function telephoneLink(number: string): string {
  return `tel:${number.replaceAll(' ', '')}`
}
