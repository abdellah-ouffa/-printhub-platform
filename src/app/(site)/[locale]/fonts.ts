import localFont from 'next/font/local'

export const instrumentSans = localFont({
  src: [
    {
      path: '../../../../node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-400-normal.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../../../../node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-500-normal.woff2',
      weight: '500',
      style: 'normal',
    },
    {
      path: '../../../../node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-600-normal.woff2',
      weight: '600',
      style: 'normal',
    },
    {
      path: '../../../../node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-700-normal.woff2',
      weight: '700',
      style: 'normal',
    },
  ],
  variable: '--f-sans',
  display: 'swap',
  adjustFontFallback: 'Arial',
})

export const instrumentSansExtended = localFont({
  src: [
    {
      path: '../../../../node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-ext-400-normal.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../../../../node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-ext-500-normal.woff2',
      weight: '500',
      style: 'normal',
    },
    {
      path: '../../../../node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-ext-600-normal.woff2',
      weight: '600',
      style: 'normal',
    },
    {
      path: '../../../../node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-ext-700-normal.woff2',
      weight: '700',
      style: 'normal',
    },
  ],
  variable: '--f-sans-ext',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF',
    },
  ],
})

export const instrumentSerif = localFont({
  src: [
    {
      path: '../../../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../../../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2',
      weight: '400',
      style: 'italic',
    },
  ],
  variable: '--f-serif',
  display: 'swap',
  adjustFontFallback: 'Times New Roman',
})

export const instrumentSerifExtended = localFont({
  src: [
    {
      path: '../../../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-ext-400-normal.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../../../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-ext-400-italic.woff2',
      weight: '400',
      style: 'italic',
    },
  ],
  variable: '--f-serif-ext',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF',
    },
  ],
})

export const fontVariables = [
  instrumentSans,
  instrumentSansExtended,
  instrumentSerif,
  instrumentSerifExtended,
]
  .map(({ variable }) => variable)
  .join(' ')
