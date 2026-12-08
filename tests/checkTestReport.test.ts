import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(import.meta.dirname, '..')
const fixture = (name: string) => path.join(ROOT, 'tests/fixtures/test-reports', name)
const PLAYWRIGHT_SKIPS = fixture('playwright-expected-skips.json')

function check(kind: string, report: string, expectedSkips?: string) {
  const args = ['scripts/check-test-report.mjs', kind, fixture(report)]
  if (expectedSkips) args.push(expectedSkips)
  const run = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8' })
  return { code: run.status, errors: run.stderr }
}

describe('Playwright report gate', () => {
  it('accepts passing tests with only the listed skips', () => {
    expect(check('playwright', 'playwright-passing.json', PLAYWRIGHT_SKIPS).code).toBe(0)
  })

  it('rejects a failed test', () => {
    const result = check('playwright', 'playwright-failed.json', PLAYWRIGHT_SKIPS)
    expect(result.code).toBe(1)
    expect(result.errors).toContain('Not passed: desktop › home.spec.js › sends a quote (failed)')
  })

  it('rejects a skip that is not listed', () => {
    const result = check('playwright', 'playwright-unexpected-skip.json', PLAYWRIGHT_SKIPS)
    expect(result.code).toBe(1)
    expect(result.errors).toContain('Unexpected skip: desktop › home.spec.js › sends a quote')
  })

  it('rejects a listed skip that did not happen', () => {
    const result = check('playwright', 'playwright-failed.json', PLAYWRIGHT_SKIPS)
    expect(result.errors).toContain('Expected skip did not happen')
  })

  it('rejects a report without tests', () => {
    const result = check('playwright', 'playwright-empty.json')
    expect(result.code).toBe(1)
    expect(result.errors).toContain('No tests ran.')
  })

  it('rejects a global runner error even when every test passed', () => {
    const result = check('playwright', 'playwright-global-error.json', PLAYWRIGHT_SKIPS)
    expect(result.code).toBe(1)
    expect(result.errors).toContain('Runner error: Error: global setup failed')
  })

  it('rejects a test that only passed on a retry', () => {
    const result = check('playwright', 'playwright-flaky.json', PLAYWRIGHT_SKIPS)
    expect(result.code).toBe(1)
    expect(result.errors).toContain(
      'Not passed: desktop › home.spec.js › opens the home page (flaky)',
    )
  })

  it('rejects totals that do not match the listed tests', () => {
    const result = check('playwright', 'playwright-inconsistent.json', PLAYWRIGHT_SKIPS)
    expect(result.code).toBe(1)
    expect(result.errors).toContain('Playwright stats.unexpected is 2 but the listed tests give 0.')
  })
})

describe('Vitest report gate', () => {
  it('accepts a passing run', () => {
    expect(check('vitest', 'vitest-passing.json').code).toBe(0)
  })

  it('rejects a failed test', () => {
    const result = check('vitest', 'vitest-failed.json')
    expect(result.code).toBe(1)
    expect(result.errors).toContain('Vitest reported the run as unsuccessful.')
  })

  it('rejects a skipped test when no skip is allowed', () => {
    const result = check('vitest', 'vitest-skipped.json')
    expect(result.code).toBe(1)
    expect(result.errors).toContain('Unexpected skip: store needs a database')
  })

  it('rejects a run without tests', () => {
    expect(check('vitest', 'vitest-empty.json').errors).toContain('No tests ran.')
  })

  it('rejects a test file that failed to load', () => {
    const result = check('vitest', 'vitest-file-error.json')
    expect(result.code).toBe(1)
    expect(result.errors).toContain('Test file tests/b.test.ts ended as failed: Cannot find module')
  })

  it('rejects a report it cannot read', () => {
    expect(check('vitest', 'missing.json').code).toBe(1)
  })
})
