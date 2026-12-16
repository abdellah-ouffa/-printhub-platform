import type { GlobalConfig, Payload, PayloadRequest } from 'payload'
import { isLocale, LOCALES } from '@/config/locales'
import { adminsOnly } from '@/domains/identity/access'
import { MAX_RECIPIENTS, parseRecipientList, type RecipientProblem } from './addresses'
import type { AlertKind, Route } from './outbox'

const PROBLEM_TEXT: Record<RecipientProblem, string> = {
  invalid: 'Une adresse est invalide. Indiquez une adresse e-mail simple par ligne.',
  duplicate: 'Une adresse apparaît deux fois.',
  'too-many': `Indiquez au plus ${MAX_RECIPIENTS} adresses.`,
}

const validRecipients = (value: unknown) => {
  const { problems } = parseRecipientList(value)
  return problems.length ? problems.map((problem) => PROBLEM_TEXT[problem]).join(' ') : true
}

const recipientField = (name: string, label: string) => ({
  name,
  label,
  type: 'textarea' as const,
  maxLength: 1500,
  validate: validRecipients,
  admin: {
    description:
      'Une adresse par ligne. Seules les adresses également autorisées dans la configuration du serveur reçoivent les alertes.',
  },
})

export const NotificationSettings: GlobalConfig = {
  slug: 'notification-settings',
  label: { fr: 'Alertes e-mail', ar: 'تنبيهات البريد', en: 'Email alerts' },
  admin: {
    group: 'Administration',
    description:
      'Destinataires des alertes envoyées à l’équipe pour chaque nouvelle demande. Réservé aux administrateurs.',
  },
  access: { read: adminsOnly, update: adminsOnly },
  fields: [
    {
      name: 'enabled',
      label: 'Envoyer les alertes',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          'Désactivé : les demandes restent enregistrées dans l’administration, sans alerte e-mail.',
      },
    },
    {
      name: 'locale',
      label: 'Langue des alertes',
      type: 'select',
      required: true,
      defaultValue: 'fr',
      options: LOCALES.map((value) => ({ label: value.toUpperCase(), value })),
    },
    recipientField('quoteRecipients', 'Destinataires des demandes de devis'),
    recipientField('contactRecipients', 'Destinataires des messages de contact'),
  ],
}

export async function currentRoute(
  payload: Payload,
  kind: AlertKind,
  req?: PayloadRequest,
): Promise<Route> {
  const settings = await payload.findGlobal({
    slug: 'notification-settings',
    depth: 0,
    overrideAccess: true,
    ...(req ? { req } : {}),
  })
  const list = kind === 'quote' ? settings.quoteRecipients : settings.contactRecipients
  const { addresses } = parseRecipientList(list)
  const locale =
    typeof settings.locale === 'string' && isLocale(settings.locale) ? settings.locale : 'fr'
  return { enabled: settings.enabled === true, recipients: addresses, locale }
}
