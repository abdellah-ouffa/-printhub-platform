import { readFileSync } from 'node:fs'

const ALLOWED = [
  'MIT',
  'MIT-0',
  'ISC',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  '0BSD',
  'OFL-1.1',
  'BlueOak-1.0.0',
  'CC-BY-4.0',
  'MPL-2.0',
  'Python-2.0',
  'WTFPL',
  'LGPL-3.0-or-later',
]
const VERIFIED_IN_LICENSE_FILE = {
  'node_modules/busboy': 'MIT',
  'node_modules/streamsearch': 'MIT',
}

const { packages } = JSON.parse(readFileSync('package-lock.json', 'utf8'))
const shipped = Object.entries(packages)
  .filter(([name, entry]) => name !== '' && !entry.dev)
  .map(([name, entry]) => ({
    name,
    license: entry.license ?? VERIFIED_IN_LICENSE_FILE[name] ?? 'UNKNOWN',
  }))

function isAllowed(license) {
  const alternatives = license.replace(/[()]/g, '').split(' OR ')
  return alternatives.some((option) =>
    option.split(' AND ').every((part) => ALLOWED.includes(part)),
  )
}

for (const [license, entries] of Map.groupBy(shipped, (entry) => entry.license)) {
  console.log(`${license}: ${entries.length}`)
}
const rejected = shipped.filter((entry) => !isAllowed(entry.license))
if (rejected.length > 0) {
  console.error('Review these licences:', rejected)
  process.exit(1)
}
