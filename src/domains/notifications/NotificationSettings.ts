import type { GlobalConfig, Payload, PayloadRequest } from 'payload'
import { isLocale, LOCALE_NAMES, LOCALES } from '@/config/locales'
import { adminsOnly } from '@/domains/identity/access'
import { MAX_RECIPIENTS, parseRecipientList, type RecipientProblem } from './addresses'
import type { AlertKind, Route } from './outbox'
import { ADMIN_GROUPS, GLOBAL_LABELS, translatedText, type Translated } from '@/config/adminLabels'

const PROBLEM_TEXT: Record<RecipientProblem, Translated> = {
  invalid: {
    fr: 'Une adresse est invalide. Indiquez une adresse e-mail simple par ligne.',
    ar: 'أحد العناوين غير صالح. أدخلوا عنوان بريد إلكتروني بسيطًا في كل سطر.',
    en: 'An address is invalid. Enter one plain email address per line.',
  },
  duplicate: {
    fr: 'Une adresse apparaît deux fois.',
    ar: 'أحد العناوين مكرر.',
    en: 'An address appears twice.',
  },
  'too-many': {
    fr: `Indiquez au plus ${MAX_RECIPIENTS} adresses.`,
    ar: `أدخلوا ${MAX_RECIPIENTS} عناوين على الأكثر.`,
    en: `Enter at most ${MAX_RECIPIENTS} addresses.`,
  },
}

const validRecipients = (
  value: unknown,
  { req }: { req?: { i18n?: { language?: string } } } = {},
) => {
  const { problems } = parseRecipientList(value)
  return problems.length
    ? problems
        .map((problem) => translatedText(PROBLEM_TEXT[problem], req?.i18n?.language))
        .join(' ')
    : true
}

const recipientField = (name: string, label: Translated) => ({
  name,
  label,
  type: 'textarea' as const,
  maxLength: 1500,
  validate: validRecipients,
  admin: {
    description: {
      fr: 'Une adresse par ligne. Seules les adresses également autorisées dans la configuration du serveur reçoivent les alertes.',
      ar: 'عنوان واحد في كل سطر. لا تصل التنبيهات إلا إلى العناوين المسموح بها أيضًا في إعدادات الخادم.',
      en: 'One address per line. Only addresses also allowed in the server configuration receive alerts.',
    },
  },
})

export const NotificationSettings: GlobalConfig = {
  slug: 'notification-settings',
  label: GLOBAL_LABELS.notifications,
  admin: {
    group: ADMIN_GROUPS.administration,
    description: {
      fr: 'Destinataires des alertes envoyées à l’équipe pour chaque nouvelle demande. Réservé aux administrateurs.',
      ar: 'مستلمو التنبيهات المرسلة إلى الفريق عند كل طلب جديد. مخصص للمسؤولين.',
      en: 'Recipients of the alerts sent to the team for each new request. Administrators only.',
    },
  },
  access: { read: adminsOnly, update: adminsOnly },
  fields: [
    {
      name: 'enabled',
      label: { fr: 'Envoyer les alertes', ar: 'إرسال التنبيهات', en: 'Send alerts' },
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description: {
          fr: 'Désactivé : pause administrative. Les demandes restent enregistrées, sans alerte e-mail.',
          ar: 'عند التعطيل: إيقاف إداري. تبقى الطلبات محفوظة دون تنبيه بالبريد.',
          en: 'Off: administrative pause. Requests are still saved, without email alerts.',
        },
      },
    },
    {
      name: 'locale',
      label: { fr: 'Langue des alertes', ar: 'لغة التنبيهات', en: 'Alert language' },
      type: 'select',
      required: true,
      defaultValue: 'fr',
      options: LOCALES.map((value) => ({ label: LOCALE_NAMES[value].full, value })),
    },
    recipientField('quoteRecipients', {
      fr: 'Destinataires des demandes de devis',
      ar: 'مستلمو طلبات عروض الأسعار',
      en: 'Quote request recipients',
    }),
    recipientField('contactRecipients', {
      fr: 'Destinataires des messages de contact',
      ar: 'مستلمو رسائل التواصل',
      en: 'Contact message recipients',
    }),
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
