import Image from 'next/image'

type BrandProps = {
  i18n?: { language?: string }
}

const SIGNATURES: Record<string, string> = {
  fr: 'Espace de gestion',
  ar: 'مساحة الإدارة',
  en: 'Management workspace',
}

export function AdminLogo() {
  return (
    <Image
      className="printhub-admin-logo"
      src="/brand/printhub-logo-clean.webp"
      width={272}
      height={88}
      alt="PrintHub"
      priority
      unoptimized
    />
  )
}

export function AdminIcon() {
  return (
    <Image
      className="printhub-admin-icon"
      src="/icon.png"
      width={32}
      height={32}
      alt="PrintHub"
      unoptimized
    />
  )
}

export function AdminSignature({ i18n }: BrandProps) {
  return (
    <p className="printhub-admin-signature">
      <bdi>PrintHub</bdi>
      <span>{SIGNATURES[i18n?.language ?? 'fr'] ?? SIGNATURES.fr}</span>
    </p>
  )
}
