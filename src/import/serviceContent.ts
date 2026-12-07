import type { ServiceProject } from '@/domains/catalog/serviceProjects'
import type { LocalizedText } from './dataset'

type ServiceHighlight = { label: LocalizedText }
type ServiceContent = {
  key: string
  image: string
  secondImage?: string
  previousImage?: string
  title: LocalizedText
  summary: LocalizedText
  projects: ServiceProject[]
  highlights: ServiceHighlight[]
}

export const SERVICES: ServiceContent[] = [
  {
    key: 'signage',
    image: 'service-signage',
    secondImage: 'service-signage-acrylic',
    previousImage: 'signage-acrylic-wall',
    title: { fr: 'Enseignes & signalétique', ar: 'لافتات وتشوير', en: 'Signs & signage' },
    summary: {
      fr: 'Caissons lumineux, lettres en relief, panneaux et orientation.',
      ar: 'صناديق مضيئة، حروف بارزة، لوحات ولافتات توجيه.',
      en: 'Light boxes, raised letters, panels and wayfinding.',
    },
    projects: ['shop', 'brand', 'promote'],
    highlights: [
      {
        label: {
          fr: 'Signalétique & panneaux',
          ar: 'تشوير ولوحات',
          en: 'Signage & display panels',
        },
      },
      { label: { fr: 'Enseignes murales', ar: 'لافتات جدارية', en: 'Wall signs' } },
      {
        label: {
          fr: 'Totems & panneaux directionnels',
          ar: 'أعمدة ولوحات توجيه',
          en: 'Totems & wayfinding',
        },
      },
      {
        label: {
          fr: 'Plaques plexiglas sur pieds',
          ar: 'لوحات بلكسي بقواعد',
          en: 'Acrylic plaques on feet',
        },
      },
    ],
  },
  {
    key: 'large-format',
    image: 'service-large-format',
    previousImage: 'campaign-large-format',
    title: { fr: 'Impression grand format', ar: 'طباعة كبيرة الحجم', en: 'Large-format printing' },
    summary: {
      fr: 'Bâches, toiles, affiches et adhésifs pour l’intérieur et l’extérieur.',
      ar: 'لافتات قماشية، ملصقات كبيرة ولاصقات للداخل والخارج.',
      en: 'Banners, canvas, posters and adhesives for indoor and outdoor use.',
    },
    projects: ['shop', 'event', 'promote'],
    highlights: [
      { label: { fr: 'Bâches PVC', ar: 'لافتات PVC', en: 'PVC banners' } },
      { label: { fr: 'Bâches microperforées', ar: 'لافتات مثقّبة', en: 'Mesh banners' } },
      {
        label: {
          fr: 'Affiches grand format',
          ar: 'ملصقات كبيرة الحجم',
          en: 'Large-format posters',
        },
      },
      { label: { fr: 'Drapeaux publicitaires', ar: 'أعلام إعلانية', en: 'Advertising flags' } },
    ],
  },
  {
    key: 'commercial-print',
    image: 'service-commercial-print',
    previousImage: 'brochures-showcase',
    title: { fr: 'Imprimés commerciaux', ar: 'مطبوعات تجارية', en: 'Commercial printing' },
    summary: {
      fr: 'Cartes de visite, flyers, brochures et catalogues.',
      ar: 'بطاقات أعمال، منشورات، كتيّبات وكتالوجات.',
      en: 'Business cards, flyers, brochures and catalogues.',
    },
    projects: ['brand', 'promote', 'event'],
    highlights: [
      { label: { fr: 'Cartes de visite', ar: 'بطاقات أعمال', en: 'Business cards' } },
      { label: { fr: 'Flyers', ar: 'منشورات إعلانية', en: 'Flyers' } },
      { label: { fr: 'Brochures & dépliants', ar: 'كتيّبات ومطويات', en: 'Brochures & leaflets' } },
      {
        label: {
          fr: 'Papier à en-tête & enveloppes',
          ar: 'ورق بترويسة وأظرفة',
          en: 'Letterheads & envelopes',
        },
      },
      {
        label: {
          fr: 'Calendriers & sous-mains',
          ar: 'تقاويم ولوازم مكتب',
          en: 'Calendars & desk pads',
        },
      },
    ],
  },
  {
    key: 'packaging-labels',
    image: 'service-packaging',
    previousImage: 'coffee-packaging-koutoubia',
    title: { fr: 'Packaging & étiquettes', ar: 'تغليف وملصقات', en: 'Packaging & labels' },
    summary: {
      fr: 'Étiquettes adhésives, sachets et emballages personnalisés.',
      ar: 'ملصقات لاصقة، أكياس وعبوات بتصميم خاص.',
      en: 'Adhesive labels, pouches and custom packaging.',
    },
    projects: ['shop', 'brand', 'gift'],
    highlights: [
      {
        label: {
          fr: 'Packaging café & étiquettes',
          ar: 'تغليف القهوة والملصقات',
          en: 'Coffee packaging & labels',
        },
      },
      { label: { fr: 'Packaging luxe', ar: 'تغليف فاخر', en: 'Luxury packaging' } },
      { label: { fr: 'Boîtes d’expédition', ar: 'علب الشحن', en: 'Shipping boxes' } },
      { label: { fr: 'Étiquettes en rouleau', ar: 'ملصقات في لفّات', en: 'Roll labels' } },
      { label: { fr: 'Stickers découpés', ar: 'ملصقات بقصّ خاص', en: 'Die-cut stickers' } },
      { label: { fr: 'Gobelets café', ar: 'أكواب القهوة', en: 'Coffee cups' } },
    ],
  },
  {
    key: 'bags-textile',
    image: 'service-textile',
    previousImage: 'paper-bags-pair',
    title: { fr: 'Sacs & textile', ar: 'أكياس ونسيج', en: 'Bags & textiles' },
    summary: {
      fr: 'Sacs en papier personnalisés, T-shirts et textiles imprimés.',
      ar: 'أكياس ورقية مخصّصة، قمصان ومنسوجات مطبوعة.',
      en: 'Custom paper bags, T-shirts and printed textiles.',
    },
    projects: ['brand', 'event', 'gift'],
    highlights: [
      { label: { fr: 'Sacs en papier', ar: 'أكياس ورقية', en: 'Paper shopping bags' } },
      { label: { fr: 'T-shirts & textile', ar: 'قمصان ونسيج', en: 'T-shirts & apparel' } },
      { label: { fr: 'T-shirts imprimés', ar: 'قمصان مطبوعة', en: 'Printed T-shirts' } },
    ],
  },
  {
    key: 'windows-vehicles',
    image: 'service-vehicles',
    previousImage: 'campaign-marrakech-shops-events',
    title: { fr: 'Vitrines & véhicules', ar: 'واجهات ومركبات', en: 'Windows & vehicles' },
    summary: {
      fr: 'Vitrophanie, adhésifs de vitrine et marquage de véhicules.',
      ar: 'لاصقات الواجهات الزجاجية وتغليف المركبات.',
      en: 'Window graphics, shopfront adhesives and vehicle marking.',
    },
    projects: ['shop', 'promote'],
    highlights: [
      { label: { fr: 'Fourgons', ar: 'شاحنات صغيرة مغلقة', en: 'Vans' } },
      { label: { fr: 'Citadines', ar: 'سيارات المدينة', en: 'City cars' } },
      { label: { fr: 'Habillage de vitrine', ar: 'تغليف الواجهات', en: 'Shopfront graphics' } },
      { label: { fr: 'Film dépoli', ar: 'فيلم مصنفر', en: 'Frosted film' } },
      { label: { fr: 'Vitrophanie décorative', ar: 'زخرفة الزجاج', en: 'Decorative window film' } },
    ],
  },
  {
    key: 'graphic-design',
    image: 'service-design',
    title: { fr: 'Création graphique', ar: 'التصميم الغرافيكي', en: 'Graphic design' },
    summary: {
      fr: 'Logo, charte, maquettes et fichiers prêts à imprimer : nos graphistes préparent et vérifient chaque projet.',
      ar: 'شعار وهوية بصرية وتصاميم وملفات جاهزة للطباعة: مصممونا يُعِدّون كل مشروع ويتحققون منه.',
      en: 'Logos, brand guidelines, layouts and print-ready files: our designers prepare and check every project.',
    },
    projects: ['brand', 'shop', 'promote'],
    highlights: [
      {
        label: {
          fr: 'Logo & identité visuelle',
          ar: 'شعار وهوية بصرية',
          en: 'Logo & visual identity',
        },
      },
      { label: { fr: 'Maquettes sur mesure', ar: 'تصاميم حسب الطلب', en: 'Custom layouts' } },
      {
        label: {
          fr: 'Préparation de fichiers',
          ar: 'تجهيز الملفات للطباعة',
          en: 'Print-ready files',
        },
      },
      { label: { fr: 'Cartes sur mesure', ar: 'بطاقات حسب الطلب', en: 'Custom cards' } },
    ],
  },
  {
    key: 'events-displays',
    image: 'service-events',
    title: {
      fr: 'Roll-up, PLV & événements',
      ar: 'رول أب وعرض ترويجي وفعاليات',
      en: 'Roll-ups, displays & events',
    },
    summary: {
      fr: 'Roll-up, stands, comptoirs et présentoirs pour vos salons, lancements et points de vente.',
      ar: 'لافتات رول أب وأجنحة ومنضدات استقبال وحوامل عرض لمعارضكم وإطلاقاتكم ونقاط البيع.',
      en: 'Roll-ups, stands, counters and displays for your fairs, launches and points of sale.',
    },
    projects: ['event', 'promote'],
    highlights: [
      {
        label: {
          fr: 'Roll-up & chevalets',
          ar: 'رول أب وحوامل إعلانية',
          en: 'Roll-ups & A-boards',
        },
      },
      {
        label: {
          fr: 'Murs d’image & X-banners',
          ar: 'جدران عرض وإكس بانر',
          en: 'Backdrops & X-banners',
        },
      },
      { label: { fr: 'Comptoirs d’accueil', ar: 'منصّات استقبال', en: 'Welcome counters' } },
      { label: { fr: 'Présentoirs PLV', ar: 'حوامل عرض المنتجات', en: 'Retail displays' } },
      { label: { fr: 'Stands d’exposition', ar: 'أجنحة المعارض', en: 'Exhibition stands' } },
      { label: { fr: 'Affiches d’événement', ar: 'ملصقات الفعاليات', en: 'Event posters' } },
    ],
  },
  {
    key: 'photo-gifts',
    image: 'service-photo',
    title: { fr: 'Souvenirs photos', ar: 'تذكارات الصور', en: 'Photo keepsakes' },
    summary: {
      fr: 'Tirages, cadres, toiles, magnets et collages pour garder et offrir vos plus beaux moments.',
      ar: 'طبعات وإطارات ولوحات قماشية ومغناطيسات وكولاج لحفظ أجمل لحظاتكم وإهدائها.',
      en: 'Prints, frames, canvases, magnets and collages to keep and share your best moments.',
    },
    projects: ['gift'],
    highlights: [
      { label: { fr: 'Cadres photo', ar: 'إطارات صور', en: 'Photo frames' } },
      { label: { fr: 'Collages photo', ar: 'كولاج صور', en: 'Photo collages' } },
      { label: { fr: 'Magnets photo', ar: 'مغناطيس بالصور', en: 'Photo magnets' } },
      { label: { fr: 'Cartes postales', ar: 'بطاقات بريدية', en: 'Postcards' } },
      { label: { fr: 'Posters décoratifs', ar: 'بوسترات ديكور', en: 'Decorative posters' } },
    ],
  },
  {
    key: 'promotional-gifts',
    image: 'service-goodies',
    title: {
      fr: 'Goodies & objets publicitaires',
      ar: 'هدايا وأدوات إشهارية',
      en: 'Promotional gifts',
    },
    summary: {
      fr: 'Mugs, stylos, gourdes, carnets et coffrets à vos couleurs, pour vos clients et vos équipes.',
      ar: 'أكواب وأقلام وقوارير ودفاتر وعلب هدايا بألوانكم، لعملائكم وفرقكم.',
      en: 'Mugs, pens, bottles, notebooks and gift sets in your colours, for clients and teams.',
    },
    projects: ['gift', 'event', 'brand'],
    highlights: [
      { label: { fr: 'Mugs personnalisés', ar: 'أكواب مخصّصة', en: 'Custom mugs' } },
      { label: { fr: 'Stylos personnalisés', ar: 'أقلام مخصّصة', en: 'Custom pens' } },
      { label: { fr: 'Gourdes & bouteilles', ar: 'قوارير وعبوات ماء', en: 'Bottles & flasks' } },
      { label: { fr: 'Porte-clés', ar: 'حمّالات مفاتيح', en: 'Key rings' } },
      { label: { fr: 'Carnets personnalisés', ar: 'دفاتر مخصّصة', en: 'Custom notebooks' } },
      {
        label: { fr: 'Coffrets d’entreprise', ar: 'أطقم هدايا الشركات', en: 'Corporate gift sets' },
      },
    ],
  },
]
