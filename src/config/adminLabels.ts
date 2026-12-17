import type { Locale } from './locales'

export type Translated = Record<Locale, string>
export type TranslatedPair = { singular: Translated; plural: Translated }

export const ADMIN_GROUPS = {
  catalog: { fr: 'Catalogue', ar: 'الكتالوج', en: 'Catalogue' },
  content: { fr: 'Contenu', ar: 'المحتوى', en: 'Content' },
  marketing: { fr: 'Marketing', ar: 'التسويق', en: 'Marketing' },
  media: { fr: 'Médias', ar: 'الوسائط', en: 'Media' },
  requests: { fr: 'Demandes', ar: 'الطلبات', en: 'Requests' },
  administration: { fr: 'Administration', ar: 'الإدارة', en: 'Administration' },
} satisfies Record<string, Translated>

export const COLLECTION_LABELS = {
  announcements: {
    singular: { fr: 'Annonce', ar: 'إعلان', en: 'Announcement' },
    plural: { fr: 'Annonces', ar: 'الإعلانات', en: 'Announcements' },
  },
  campaigns: {
    singular: { fr: 'Campagne', ar: 'حملة', en: 'Campaign' },
    plural: { fr: 'Campagnes', ar: 'الحملات', en: 'Campaigns' },
  },
  categories: {
    singular: { fr: 'Catégorie', ar: 'فئة', en: 'Category' },
    plural: { fr: 'Catégories', ar: 'الفئات', en: 'Categories' },
  },
  services: {
    singular: { fr: 'Service', ar: 'خدمة', en: 'Service' },
    plural: { fr: 'Services', ar: 'الخدمات', en: 'Services' },
  },
  clients: {
    singular: { fr: 'Client', ar: 'عميل', en: 'Client' },
    plural: { fr: 'Nos clients', ar: 'عملاؤنا', en: 'Our clients' },
  },
  subscribers: {
    singular: { fr: 'Abonné', ar: 'مشترك', en: 'Subscriber' },
    plural: { fr: 'Abonnés newsletter', ar: 'مشتركو النشرة', en: 'Newsletter subscribers' },
  },
  reviews: {
    singular: { fr: 'Avis client', ar: 'رأي عميل', en: 'Customer review' },
    plural: { fr: 'Avis clients', ar: 'آراء العملاء', en: 'Customer reviews' },
  },
  articles: {
    singular: { fr: 'Article', ar: 'مقال', en: 'Article' },
    plural: { fr: 'Actualités', ar: 'الأخبار', en: 'News' },
  },
  customers: {
    singular: { fr: 'Compte client', ar: 'حساب عميل', en: 'Customer account' },
    plural: { fr: 'Comptes clients', ar: 'حسابات العملاء', en: 'Customer accounts' },
  },
  enquiries: {
    singular: { fr: 'Demande', ar: 'طلب', en: 'Enquiry' },
    plural: { fr: 'Demandes reçues', ar: 'الطلبات الواردة', en: 'Enquiries' },
  },
  artwork: {
    singular: { fr: 'Fichier client', ar: 'ملف عميل', en: 'Customer file' },
    plural: { fr: 'Fichiers clients', ar: 'ملفات العملاء', en: 'Customer files' },
  },
  users: {
    singular: { fr: 'Compte équipe', ar: 'حساب الفريق', en: 'Team account' },
    plural: { fr: 'Comptes équipe', ar: 'حسابات الفريق', en: 'Team accounts' },
  },
  media: {
    singular: { fr: 'Image', ar: 'صورة', en: 'Image' },
    plural: { fr: 'Images', ar: 'الصور', en: 'Images' },
  },
  productFamilies: {
    singular: { fr: 'Catégorie du menu', ar: 'فئة القائمة', en: 'Menu category' },
    plural: { fr: 'Menu produits', ar: 'قائمة المنتجات', en: 'Product menu' },
  },
  offers: {
    singular: { fr: 'Offre', ar: 'عرض', en: 'Offer' },
    plural: { fr: 'Supers promos', ar: 'العروض الخاصة', en: 'Special offers' },
  },
} satisfies Record<string, TranslatedPair>

export const GLOBAL_LABELS = {
  business: { fr: 'Coordonnées', ar: 'معلومات الاتصال', en: 'Contact details' },
  homepage: { fr: 'Page d’accueil', ar: 'الصفحة الرئيسية', en: 'Homepage' },
  notifications: { fr: 'Alertes e-mail', ar: 'تنبيهات البريد', en: 'Email alerts' },
} satisfies Record<string, Translated>

export const ADMIN_TRANSLATIONS = {
  fr: { general: { locale: 'Langue du contenu', language: 'Langue de l’interface' } },
  ar: { general: { locale: 'لغة المحتوى', language: 'لغة الواجهة' } },
  en: { general: { locale: 'Content language', language: 'Interface language' } },
} satisfies Record<Locale, { general: { locale: string; language: string } }>

export function translatedText(value: Translated, language: unknown): string {
  return value[language === 'ar' || language === 'en' ? language : 'fr']
}
