import type { Locale } from '@/config/locales'

type Heading = { kicker: string; title: string; accent?: string; titleEnd?: string; intro?: string }
type TitledText = { title: string; text: string }
type HomepageContent = {
  hero: Heading & { note: string }
  services: Heading
  catalogue: Heading & { note: string }
  clients: Heading
  method: Heading & { steps: TitledText[]; commitments: TitledText[] }
  news: Heading
  quote: Heading
  contact: Heading
}

export const HOMEPAGE: Record<Locale, HomepageContent> = {
  fr: {
    hero: {
      kicker: 'Impression & signalétique — Marrakech',
      title: 'L’impression,',
      accent: 'avec soin',
      titleEnd: 'et précision.',
      intro:
        'Enseignes, signalétique, imprimés, packaging et textile : PrintHub accompagne vos projets de la maquette à la pose.',
      note: 'Réponse avec un devis détaillé. Sans engagement.',
    },
    services: {
      kicker: 'Services',
      title: 'Tous nos savoir-faire,',
      accent: 'un seul',
      titleEnd: 'interlocuteur.',
    },
    catalogue: {
      kicker: 'Nos supports',
      title: 'Du papier à l’enseigne,',
      accent: 'la même exigence.',
      note: 'Visuels de présentation aux couleurs de PrintHub. Les couleurs et finitions montrées sont des exemples, pas un stock disponible.',
    },
    clients: {
      kicker: 'Nos clients',
      title: 'Des entreprises qui',
      accent: 'impriment avec nous.',
      intro:
        'Quelques entreprises qui nous ont confié leurs supports imprimés, présentées avec leur accord.',
    },
    method: {
      kicker: 'Méthode & qualité',
      title: 'Un bon support se décide',
      accent: 'sur place',
      titleEnd: 'autant qu’à l’atelier.',
      steps: [
        { title: 'Échange & relevé', text: 'Votre besoin, l’emplacement et les dimensions.' },
        {
          title: 'Proposition & devis',
          text: 'Matériaux, finitions et pose, détaillés poste par poste.',
        },
        {
          title: 'Maquette & BAT',
          text: 'Fichiers préparés, bon à tirer soumis à validation.',
        },
        { title: 'Fabrication', text: 'Impression, découpe, assemblage et contrôle.' },
        { title: 'Pose ou livraison', text: 'Installation sur site, livraison ou retrait.' },
      ],
      commitments: [
        {
          title: 'Fichiers vérifiés',
          text: 'Résolution, fonds perdus, polices et couleurs contrôlés avant production.',
        },
        {
          title: 'Matériaux adaptés',
          text: 'Choisis selon l’exposition, l’usage et la durée prévue.',
        },
        {
          title: 'Validation du BAT',
          text: 'La fabrication démarre après votre accord sur le bon à tirer.',
        },
      ],
    },
    news: { kicker: 'Actualités', title: 'La vie', accent: 'de l’atelier.' },
    quote: {
      kicker: 'Demande de devis',
      title: 'Parlons de',
      accent: 'votre projet.',
      intro:
        'Quelques informations suffisent pour commencer. Joignez vos fichiers ou des photos du lieu si vous en avez.',
    },
    contact: {
      kicker: 'Contact',
      title: 'Passez à l’atelier ou',
      accent: 'écrivez-nous.',
      intro:
        'Apportez vos fichiers, vos mesures ou vos idées : nous regardons ensemble le support le plus adapté.',
    },
  },
  ar: {
    hero: {
      kicker: 'طباعة وتشوير — مراكش',
      title: 'الطباعة،',
      accent: 'بعناية',
      titleEnd: 'ودقة.',
      intro:
        'لافتات، تشوير، مطبوعات، تغليف ونسيج: ترافقكم PrintHub في مشاريعكم من التصميم الأولي إلى التركيب.',
      note: 'نردّ بعرض سعر مفصَّل، دون أي التزام.',
    },
    services: { kicker: 'الخدمات', title: 'كل خبراتنا،', accent: 'ومحاور واحد.' },
    catalogue: {
      kicker: 'مطبوعاتنا',
      title: 'من الورق إلى اللافتة،',
      accent: 'بالعناية نفسها.',
      note: 'صور عرض بألوان PrintHub. الألوان والتشطيبات المعروضة أمثلة فقط وليست مخزونًا متوفرًا.',
    },
    clients: {
      kicker: 'عملاؤنا',
      title: 'شركات',
      accent: 'تطبع معنا.',
      intro: 'بعض الشركات التي أوكلت إلينا مطبوعاتها، معروضة بموافقتها.',
    },
    method: {
      kicker: 'المنهجية والجودة',
      title: 'اختيار الدعامة المناسبة يتمّ',
      accent: 'في الموقع',
      titleEnd: 'بقدر ما يتمّ في الورشة.',
      steps: [
        { title: 'تبادل ومعاينة', text: 'حاجتكم، الموقع والمقاسات.' },
        { title: 'اقتراح وعرض سعر', text: 'المواد والتشطيبات والتركيب، مفصّلة بندًا بندًا.' },
        { title: 'نموذج وموافقة على الطبع', text: 'ملفات مُعدّة ونسخة تجريبية تُعرض عليكم للموافقة.' },
        { title: 'التصنيع', text: 'الطباعة والقصّ والتجميع والمراقبة.' },
        { title: 'التركيب أو التسليم', text: 'تركيب في الموقع، توصيل أو استلام من الورشة.' },
      ],
      commitments: [
        { title: 'ملفات مُراجَعة', text: 'الدقة والهوامش والخطوط والألوان تُراجَع قبل الإنتاج.' },
        { title: 'مواد ملائمة', text: 'تُختار حسب التعرّض والاستعمال والمدة المتوقعة.' },
        {
          title: 'الموافقة على النسخة التجريبية',
          text: 'يبدأ التصنيع بعد موافقتكم على النسخة التجريبية.',
        },
      ],
    },
    news: { kicker: 'الأخبار', title: 'حياة', accent: 'الورشة.' },
    quote: {
      kicker: 'طلب عرض سعر',
      title: 'لنتحدّث عن',
      accent: 'مشروعكم.',
      intro: 'بعض المعلومات تكفي للبدء. أرفقوا ملفاتكم أو صورًا للموقع إن وُجدت.',
    },
    contact: {
      kicker: 'اتصلوا بنا',
      title: 'زوروا الورشة أو',
      accent: 'راسلونا.',
      intro: 'أحضروا ملفاتكم أو مقاساتكم أو أفكاركم: نبحث معًا عن الحلّ الأنسب.',
    },
  },
  en: {
    hero: {
      kicker: 'Printing & signage — Marrakech',
      title: 'Printing,',
      accent: 'with care',
      titleEnd: 'and precision.',
      intro:
        'Signs, signage, print, packaging and textiles: PrintHub supports your projects from artwork to installation.',
      note: 'We reply with a detailed quote. No obligation.',
    },
    services: {
      kicker: 'Services',
      title: 'Every craft,',
      accent: 'one point',
      titleEnd: 'of contact.',
    },
    catalogue: {
      kicker: 'Our products',
      title: 'From paper to signage,',
      accent: 'the same standards.',
      note: 'Presentation visuals in PrintHub colours. Colours and finishes shown are examples, not available stock.',
    },
    clients: {
      kicker: 'Our clients',
      title: 'Businesses that',
      accent: 'print with us.',
      intro: 'Some of the businesses that trusted us with their print, shown with their agreement.',
    },
    method: {
      kicker: 'Method & quality',
      title: 'The right product is decided',
      accent: 'on site',
      titleEnd: 'as much as in the workshop.',
      steps: [
        { title: 'Discussion & survey', text: 'Your need, the location and the dimensions.' },
        {
          title: 'Proposal & quote',
          text: 'Materials, finishes and installation, itemised.',
        },
        { title: 'Artwork & proof', text: 'Files prepared, proof submitted for approval.' },
        { title: 'Production', text: 'Printing, cutting, assembly and checks.' },
        {
          title: 'Installation or delivery',
          text: 'On-site installation, delivery or collection.',
        },
      ],
      commitments: [
        {
          title: 'Checked files',
          text: 'Resolution, bleed, fonts and colours checked before production.',
        },
        {
          title: 'Suitable materials',
          text: 'Chosen for exposure, use and expected lifetime.',
        },
        { title: 'Proof approval', text: 'Production starts once you approve the proof.' },
      ],
    },
    news: { kicker: 'News', title: 'Life at', accent: 'the workshop.' },
    quote: {
      kicker: 'Quote request',
      title: 'Let’s talk about',
      accent: 'your project.',
      intro:
        'A few details are enough to start. Attach your files or site photos if you have them.',
    },
    contact: {
      kicker: 'Contact',
      title: 'Visit the workshop or',
      accent: 'write to us.',
      intro:
        'Bring your files, measurements or ideas: we’ll find the most suitable product together.',
    },
  },
}
