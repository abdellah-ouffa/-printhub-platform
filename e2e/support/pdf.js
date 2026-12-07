const OBJECTS = [
  '<</Type/Catalog/Pages 2 0 R>>',
  '<</Type/Pages/Kids[3 0 R]/Count 1>>',
  '<</Type/Page/Parent 2 0 R/MediaBox[0 0 72 72]>>',
]

export function createPdf() {
  let document = '%PDF-1.4\n'
  const offsets = OBJECTS.map((body, index) => {
    const offset = document.length
    document += `${index + 1} 0 obj${body}endobj\n`
    return offset
  })
  const tableStart = document.length
  const rows = offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')
  document += `xref\n0 4\n0000000000 65535 f \n${rows}`
  document += `trailer<</Size 4/Root 1 0 R>>\nstartxref\n${tableStart}\n%%EOF\n`
  return Buffer.from(document)
}
