import type { Locale } from '@/config/locales'

export type AlertCopy = {
  subject: { quote: string; contact: string }
  heading: { quote: string; contact: string }
  eyebrow: string
  preheader: string
  intro: string
  reference: string
  received: string
  timeZone: string
  customer: string
  language: string
  service: string
  category: string
  quantity: string
  dimensions: string
  deadline: string
  preferredDate: string
  files: string
  action: string
  actionHint: string
  linkFallback: string
  footer: string
}

const fr: AlertCopy = {
  subject: {
    quote: 'Nouvelle demande de devis {reference}',
    contact: 'Nouveau message de contact {reference}',
  },
  heading: { quote: 'Nouvelle demande de devis', contact: 'Nouveau message de contact' },
  eyebrow: 'Alerte équipe PrintHub',
  preheader: 'Reçue le {date}. Ouvrez la fiche dans l’administration pour la traiter.',
  intro:
    'Une demande vient d’arriver sur le site. Le message complet, les coordonnées et les fichiers restent dans l’administration protégée.',
  reference: 'Référence',
  received: 'Reçue le',
  timeZone: 'heure du Maroc (Africa/Casablanca)',
  customer: 'Nom indiqué',
  language: 'Langue du formulaire',
  service: 'Service',
  category: 'Produit',
  quantity: 'Quantité',
  dimensions: 'Dimensions',
  deadline: 'Échéance',
  preferredDate: 'Date souhaitée',
  files: 'Fichiers joints',
  action: 'Ouvrir la demande',
  actionHint: 'Connexion à l’administration PrintHub requise.',
  linkFallback: 'Si le bouton ne s’affiche pas, copiez cette adresse :',
  footer:
    'Alerte automatique envoyée à l’équipe par le site PrintHub. Les réponses à cet e-mail n’apparaissent pas dans l’administration.',
}

const en: AlertCopy = {
  subject: {
    quote: 'New quote request {reference}',
    contact: 'New contact message {reference}',
  },
  heading: { quote: 'New quote request', contact: 'New contact message' },
  eyebrow: 'PrintHub team alert',
  preheader: 'Received {date}. Open the record in the admin to handle it.',
  intro:
    'A new enquiry has arrived on the website. The full message, contact details and files stay in the protected admin.',
  reference: 'Reference',
  received: 'Received',
  timeZone: 'Morocco time (Africa/Casablanca)',
  customer: 'Name given',
  language: 'Form language',
  service: 'Service',
  category: 'Product',
  quantity: 'Quantity',
  dimensions: 'Dimensions',
  deadline: 'Deadline',
  preferredDate: 'Preferred date',
  files: 'Attached files',
  action: 'Open the enquiry',
  actionHint: 'Requires signing in to the PrintHub admin.',
  linkFallback: 'If the button does not appear, copy this address:',
  footer:
    'Automatic alert sent to the team by the PrintHub website. Replies to this email do not appear in the admin.',
}

const ar: AlertCopy = {
  subject: {
    quote: 'طلب عرض سعر جديد {reference}',
    contact: 'رسالة تواصل جديدة {reference}',
  },
  heading: { quote: 'طلب عرض سعر جديد', contact: 'رسالة تواصل جديدة' },
  eyebrow: 'تنبيه لفريق PrintHub',
  preheader: 'وصل في {date}. افتحوا الطلب في لوحة الإدارة لمعالجته.',
  intro:
    'وصل طلب جديد عبر الموقع. تبقى الرسالة الكاملة وبيانات التواصل والملفات داخل لوحة الإدارة المحمية.',
  reference: 'المرجع',
  received: 'تاريخ الوصول',
  timeZone: 'بتوقيت المغرب (Africa/Casablanca)',
  customer: 'الاسم المدخل',
  language: 'لغة الاستمارة',
  service: 'الخدمة',
  category: 'المنتج',
  quantity: 'الكمية',
  dimensions: 'المقاسات',
  deadline: 'الموعد المطلوب',
  preferredDate: 'التاريخ المرغوب',
  files: 'الملفات المرفقة',
  action: 'فتح الطلب',
  actionHint: 'يتطلب تسجيل الدخول إلى لوحة إدارة PrintHub.',
  linkFallback: 'إذا لم يظهر الزر، انسخوا هذا العنوان:',
  footer:
    'تنبيه تلقائي يرسله موقع PrintHub إلى الفريق. الردود على هذه الرسالة لا تظهر في لوحة الإدارة.',
}

export const ALERT_COPY: Record<Locale, AlertCopy> = { fr, en, ar }
