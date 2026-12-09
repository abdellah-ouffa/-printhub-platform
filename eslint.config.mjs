import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'

const config = [
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'e2e/test-output/**',
      'e2e/test-results/**',
      'e2e/playwright-report/**',
      'src/migrations/**',
      'src/payload-types.ts',
      'src/app/(payload)/admin/importMap.js',
      'next-env.d.ts',
    ],
  },
  ...nextVitals,
  ...nextTypescript,
  {
    files: ['e2e/**/*.js'],
    languageOptions: {
      globals: {
        Buffer: 'readonly',
        console: 'readonly',
        document: 'readonly',
        fetch: 'readonly',
        getComputedStyle: 'readonly',
        performance: 'readonly',
        process: 'readonly',
        requestAnimationFrame: 'readonly',
        setTimeout: 'readonly',
        URL: 'readonly',
        window: 'readonly',
      },
    },
    rules: {
      'no-undef': 'error',
      'no-unreachable': 'error',
      'no-dupe-args': 'error',
      'no-duplicate-case': 'error',
      'no-constant-condition': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'CallExpression[callee.property.name=/^(click|dblclick|check|uncheck|setChecked|tap|hover|fill|selectOption)$/] > ObjectExpression > Property[key.name="force"][value.value=true]',
          message: 'Use an actionable control and a normal user interaction instead of forcing it.',
        },
        {
          selector: 'CallExpression[callee.property.name="toPass"]',
          message:
            'Wait for readiness and perform the action once instead of retrying test actions.',
        },
      ],
    },
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/ban-ts-comment': 'error',
      '@next/next/no-img-element': 'off',
      'max-lines': ['error', { max: 320, skipBlankLines: true }],
      complexity: ['error', 15],
    },
  },
]

export default config
