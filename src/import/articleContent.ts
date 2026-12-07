import type { LocalizedText } from './dataset'

type ArticleContent = {
  key: string
  cover: string
  publishedAt: string
  title: LocalizedText
  excerpt: LocalizedText
  body: Record<keyof LocalizedText, string[]>
}

export const ARTICLES: ArticleContent[] = [
  {
    key: 'prepare-print-files',
    cover: 'brochures-trifold-open',
    publishedAt: '2026-11-28T09:00:00.000Z',
    title: {
      fr: 'Préparer ses fichiers avant l’impression',
      ar: 'تحضير الملفات قبل الطباعة',
      en: 'Preparing your files for print',
    },
    excerpt: {
      fr: 'Article de démonstration : les points à vérifier avant d’envoyer une maquette.',
      ar: 'مقال تجريبي: نقاط يجب مراجعتها قبل إرسال التصميم.',
      en: 'Demonstration article: what to check before sending your artwork.',
    },
    body: {
      fr: [
        'Contrôlez les dimensions finales, la résolution des images et les fonds perdus.',
        'Vectorisez les textes ou joignez les polices, puis relisez le document avant validation.',
      ],
      ar: [
        'راجعوا المقاسات النهائية ودقة الصور وهوامش القص.',
        'حوّلوا النصوص إلى أشكال أو أرفقوا الخطوط، ثم أعيدوا قراءة المستند قبل الموافقة.',
      ],
      en: [
        'Check the final dimensions, the image resolution and the bleed.',
        'Outline the text or attach the fonts, then proofread the document before approval.',
      ],
    },
  },
  {
    key: 'choose-packaging',
    cover: 'coffee-packaging-kraft-tabs',
    publishedAt: '2026-11-20T09:00:00.000Z',
    title: {
      fr: 'Choisir un packaging adapté à son produit',
      ar: 'اختيار التغليف المناسب للمنتج',
      en: 'Choosing packaging that suits your product',
    },
    excerpt: {
      fr: 'Article de démonstration : contenu, conservation et quantité orientent le choix.',
      ar: 'مقال تجريبي: المحتوى والحفظ والكمية توجّه الاختيار.',
      en: 'Demonstration article: contents, storage and quantity guide the choice.',
    },
    body: {
      fr: [
        'Décrivez le produit, son poids et sa durée de conservation dans votre demande de devis.',
      ],
      ar: ['صِفوا المنتج ووزنه ومدة حفظه في طلب عرض السعر.'],
      en: ['Describe the product, its weight and its shelf life in your quote request.'],
    },
  },
]
