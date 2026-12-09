import { readFileSync } from 'node:fs'

const [kind, reportPath, expectedPath] = process.argv.slice(2)
if (!['vitest', 'playwright'].includes(kind) || !reportPath) {
  console.error(
    'Usage: node scripts/check-test-report.mjs vitest|playwright REPORT [EXPECTED_SKIPS]',
  )
  process.exit(2)
}

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    console.error(`Cannot read ${file}: ${error.message}`)
    process.exit(1)
  }
}

const report = readJson(reportPath)
const expected = new Set(expectedPath ? readJson(expectedPath) : [])
const problems = []

const isCount = (value) => Number.isInteger(value) && value >= 0

function vitestResults() {
  if (!Array.isArray(report.testResults)) {
    problems.push('The report has no testResults list.')
    return []
  }
  if (report.success !== true) problems.push('Vitest reported the run as unsuccessful.')
  if (report.numFailedTestSuites !== 0) {
    problems.push(
      `Vitest reported ${report.numFailedTestSuites ?? 'an unknown number of'} failed test files.`,
    )
  }
  for (const file of report.testResults) {
    if (file.status !== 'passed') {
      problems.push(
        `Test file ${file.name} ended as ${file.status}: ${file.message || 'no message'}`,
      )
    }
  }
  const results = report.testResults.flatMap((file) =>
    (file.assertionResults ?? []).map((test) => ({
      name: test.fullName,
      status: test.status === 'pending' || test.status === 'todo' ? 'skipped' : test.status,
    })),
  )
  const totals = {
    numTotalTests: results.length,
    numPassedTests: results.filter((result) => result.status === 'passed').length,
    numFailedTests: results.filter((result) => result.status === 'failed').length,
  }
  for (const [field, count] of Object.entries(totals)) {
    if (report[field] !== count) {
      problems.push(`Vitest ${field} is ${report[field]} but the listed tests give ${count}.`)
    }
  }
  return results
}

const PLAYWRIGHT_STATUS = {
  expected: 'passed',
  skipped: 'skipped',
  unexpected: 'failed',
  flaky: 'flaky',
}

function playwrightResults() {
  if (!Array.isArray(report.suites)) {
    problems.push('The report has no suites list.')
    return []
  }
  if (!Array.isArray(report.errors)) {
    problems.push('The report has no errors list.')
  } else {
    for (const error of report.errors) {
      problems.push(`Runner error: ${error.message ?? JSON.stringify(error)}`)
    }
  }
  const results = []
  const visit = (suite, path) => {
    const here = suite.title ? [...path, suite.title] : path
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        results.push({
          name: `${test.projectName} › ${[...here, spec.title].join(' › ')}`,
          status: PLAYWRIGHT_STATUS[test.status] ?? `unknown (${test.status})`,
          attempts: test.results?.length ?? 0,
        })
      }
    }
    for (const child of suite.suites ?? []) visit(child, here)
  }
  for (const suite of report.suites) visit(suite, [])

  const stats = report.stats ?? {}
  const totals = {
    expected: results.filter((result) => result.status === 'passed').length,
    skipped: results.filter((result) => result.status === 'skipped').length,
    unexpected: results.filter((result) => result.status === 'failed').length,
    flaky: results.filter((result) => result.status === 'flaky').length,
  }
  for (const [field, count] of Object.entries(totals)) {
    if (!isCount(stats[field])) {
      problems.push(`Playwright stats.${field} is missing.`)
    } else if (stats[field] !== count) {
      problems.push(
        `Playwright stats.${field} is ${stats[field]} but the listed tests give ${count}.`,
      )
    }
  }
  for (const result of results) {
    if (result.status === 'passed' && result.attempts !== 1) {
      problems.push(`Passed after ${result.attempts} attempts: ${result.name}`)
    }
  }
  return results
}

const results = kind === 'vitest' ? vitestResults() : playwrightResults()
const named = (status) => results.filter((result) => result.status === status)
const skipped = named('skipped')
const failed = results.filter((result) => !['passed', 'skipped'].includes(result.status))

console.log(
  `${kind}: ${results.length} tests, ${named('passed').length} passed, ${skipped.length} skipped, ${failed.length} failed or flaky`,
)
for (const result of skipped) console.log(`  skipped: ${result.name}`)

if (results.length === 0) problems.push('No tests ran.')
for (const result of failed) problems.push(`Not passed: ${result.name} (${result.status})`)
for (const result of skipped) {
  if (!expected.has(result.name)) problems.push(`Unexpected skip: ${result.name}`)
}
for (const name of expected) {
  if (!skipped.some((result) => result.name === name)) {
    problems.push(`Expected skip did not happen: ${name}`)
  }
}

if (problems.length > 0) {
  console.error([...new Set(problems)].join('\n'))
  process.exit(1)
}
