import { readFileSync } from 'node:fs'

const [auditPath, lockfile] = process.argv.slice(2)
if (!auditPath || !lockfile) {
  console.error('Usage: node scripts/check-dependency-audit.mjs AUDIT_JSON LOCKFILE_LABEL')
  process.exit(2)
}

const audit = JSON.parse(readFileSync(auditPath, 'utf8'))
if (!audit.vulnerabilities || !audit.metadata) {
  console.error(
    'npm audit did not return a report. The audit may have failed to reach the registry.',
  )
  process.exit(1)
}
const { exceptions } = JSON.parse(readFileSync('security/dependency-exceptions.json', 'utf8'))
const today = new Date().toISOString().slice(0, 10)
const active = exceptions.filter((entry) => entry.lockfile === lockfile)

const advisoryOf = (source) => source.url?.split('/').at(-1) ?? source.source

function advisoriesFor(name, seen = new Set()) {
  if (seen.has(name)) return []
  seen.add(name)
  const entry = audit.vulnerabilities[name]
  return (entry?.via ?? []).flatMap((via) =>
    typeof via === 'string'
      ? advisoriesFor(via, seen)
      : [{ id: advisoryOf(via), severity: via.severity }],
  )
}

const problems = []
const used = new Set()
for (const [name, entry] of Object.entries(audit.vulnerabilities)) {
  for (const advisory of advisoriesFor(name)) {
    const exception = active.find(
      (candidate) => candidate.advisory === advisory.id && candidate.packages.includes(name),
    )
    if (!exception) {
      problems.push(`${name}: ${advisory.id} (${advisory.severity}) has no recorded exception`)
    } else if (exception.expires < today) {
      problems.push(`${name}: the exception for ${advisory.id} expired on ${exception.expires}`)
    } else {
      used.add(exception.advisory)
    }
  }
  if (entry.severity === 'critical') problems.push(`${name}: critical findings are never excepted`)
}

const totals = audit.metadata.vulnerabilities
console.log(
  `${lockfile}: ${totals.total} vulnerable packages (critical ${totals.critical}, high ${totals.high}, moderate ${totals.moderate}, low ${totals.low})`,
)
for (const exception of active) {
  const state = used.has(exception.advisory) ? 'applies' : 'no longer needed, remove it'
  console.log(`  exception ${exception.advisory} until ${exception.expires}: ${state}`)
}
if (problems.length > 0) {
  console.error([...new Set(problems)].join('\n'))
  process.exit(1)
}
