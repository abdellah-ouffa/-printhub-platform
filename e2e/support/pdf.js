const OBJECTS = [
  '<</Type/Catalog/Pages 2 0 R>>',
  '<</Type/Pages/Kids[3 0 R]/Count 1>>',
  '<</Type/Page/Parent 2 0 R/MediaBox[0 0 72 72]>>',
]

function paddingObject(bytes) {
  return `<</Length ${bytes}>>stream\n${'x'.repeat(bytes)}\nendstream`
}

export function createPdf(paddingBytes = 0) {
  const objects = paddingBytes > 0 ? [...OBJECTS, paddingObject(paddingBytes)] : OBJECTS
  let document = '%PDF-1.4\n'
  const offsets = objects.map((body, index) => {
    const offset = document.length
    document += `${index + 1} 0 obj${body}endobj\n`
    return offset
  })
  const tableStart = document.length
  const size = objects.length + 1
  const rows = offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')
  document += `xref\n0 ${size}\n0000000000 65535 f \n${rows}`
  document += `trailer<</Size ${size}/Root 1 0 R>>\nstartxref\n${tableStart}\n%%EOF\n`
  return Buffer.from(document)
}
