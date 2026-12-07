import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const SKIPPED = new Set([
  'node_modules',
  '.next',
  'storage',
  'demo-content',
  'migrations',
  'test-output',
  'payload-types.ts',
  'importMap.js',
  'next-env.d.ts',
  'coverage',
  '.git',
])
const SCRIPT = /\.(ts|tsx|mts|mjs|js)$/
const HASH_COMMENTED = /(\.(ya?ml|sh|ps1)|Dockerfile|\.env\.example|ignore)$/

function listFiles(directory) {
  return readdirSync(directory, { withFileTypes: true })
    .filter((entry) => !SKIPPED.has(entry.name))
    .flatMap((entry) => {
      const file = path.join(directory, entry.name)
      return entry.isDirectory() ? listFiles(file) : [file]
    })
}

function scriptHasComment(file, source) {
  const kind = file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, kind)
  let found = false
  const visit = (node) => {
    if (found) return
    if (node.kind !== ts.SyntaxKind.JsxText && node.getChildCount(tree) === 0) {
      const start = node.getFullStart()
      found = Boolean(
        ts.getLeadingCommentRanges(source, start)?.length ||
        ts.getTrailingCommentRanges(source, node.getEnd())?.length,
      )
    }
    node.getChildren(tree).forEach(visit)
  }
  visit(tree)
  return found
}

function hasComment(file) {
  const source = readFileSync(file, 'utf8')
  if (SCRIPT.test(file)) return scriptHasComment(file, source)
  if (file.endsWith('.css')) return source.includes('/*')
  if (file.endsWith('.sql')) return /^\s*--/m.test(source)
  return HASH_COMMENTED.test(file) && /^\s*#(?!!)/m.test(source)
}

const offenders = listFiles('.').filter(hasComment)
if (offenders.length > 0) {
  console.error(`Comments found in:\n${offenders.join('\n')}`)
  process.exit(1)
}
console.log('No comments in authored code.')
