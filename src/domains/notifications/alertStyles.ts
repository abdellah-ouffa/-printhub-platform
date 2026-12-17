export const COLORS = {
  paper: '#f3e7dd',
  card: '#fbf6f1',
  ink: '#1b1714',
  muted: '#655a51',
  line: '#d9cabd',
  accent: '#9e1277',
  cyan: '#1f9fd8',
  magenta: '#d6198f',
  yellow: '#f2c200',
}

export const FONT =
  'Segoe UI, -apple-system, BlinkMacSystemFont, Roboto, Helvetica Neue, Arial, Tahoma, sans-serif'
export const SERIF = 'Georgia, Times New Roman, serif'

export const DARK_STYLES = `
@media (max-width: 620px) {
  .ph-card { padding: 24px 20px !important; }
  .ph-heading { font-size: 24px !important; line-height: 30px !important; }
  .ph-label, .ph-value { display: block !important; width: 100% !important; }
  .ph-value { border-top: 0 !important; padding-top: 0 !important; }
  .ph-button a { display: block !important; }
}
@media (prefers-color-scheme: dark) {
  .ph-body, .ph-outer { background: #1b1714 !important; }
  .ph-card { background: #26201c !important; border-color: #4a3f37 !important; }
  .ph-heading, .ph-value { color: #f8efe7 !important; }
  .ph-text, .ph-label, .ph-footer { color: #d9cabd !important; }
  .ph-rule { border-color: #4a3f37 !important; }
  .ph-eyebrow { color: #f3a6d6 !important; }
  .ph-brand { background: ${COLORS.paper} !important; }
}`

export const WORDMARK = {
  'font-family': SERIF,
  'font-size': '26px',
  'font-weight': 700,
  'line-height': '50px',
  color: COLORS.ink,
}
