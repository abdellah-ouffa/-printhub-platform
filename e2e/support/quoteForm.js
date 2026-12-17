import AxeBuilder from '@axe-core/playwright'
import { createPdf } from './pdf.js'

export const MAX_BYTES = 10 * 1024 * 1024

export const TEXT = {
  fr: {
    project: 'Type de projet',
    more: /^Voir \d+ autres types de projet$/,
    fewer: 'Voir moins de types de projet',
    summary: 'Vérifiez ces points avant l’envoi',
    sent: 'Demande enregistrée.',
    sections: ['Projet', 'Détails', 'Contact et fichiers'],
  },
  en: {
    project: 'Project type',
    more: /^Show \d+ more project types$/,
    fewer: 'Show fewer project types',
    summary: 'Check these points before sending',
    sent: 'Request saved.',
    sections: ['Project', 'Details', 'Contact and files'],
  },
  ar: {
    project: 'نوع المشروع',
    more: /^عرض \d+ أنواع أخرى من المشاريع$/,
    fewer: 'عرض أنواع أقل من المشاريع',
    summary: 'راجعوا هذه النقاط قبل الإرسال',
    sent: 'تم حفظ طلبكم.',
    sections: ['المشروع', 'التفاصيل', 'التواصل والملفات'],
  },
}

export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

export const pdf = (name, padding) => ({
  name,
  mimeType: 'application/pdf',
  buffer: createPdf(padding),
})

export const projects = (page, locale = 'fr') =>
  page.getByRole('group', { name: TEXT[locale].project, exact: true })
export const fileInput = (page) => page.locator('.form input[type="file"]')
export const fileNames = (page) => page.locator('.form .files .file__name')
export const isPhone = (page) => page.viewportSize().width <= 760

export async function noHorizontalOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
}

export async function axeViolations(page) {
  const results = await new AxeBuilder({ page })
    .include('#quote .form')
    .withTags(AXE_TAGS)
    .analyze()
  return results.violations.map(
    ({ id, nodes }) => `${id}: ${nodes.map((node) => node.target).join(' ')}`,
  )
}

export async function belowHeader(page, locator) {
  const [header, field] = await Promise.all([
    page.locator('.header').boundingBox(),
    locator.boundingBox(),
  ])
  return field.y >= header.y + header.height && field.y + field.height <= page.viewportSize().height
}
