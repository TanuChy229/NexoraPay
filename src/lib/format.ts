import type { Amount } from '@/onchain-money'

/** Display an exact USDC amount: thousands separators, at least 2 and at most 6 fraction digits. */
export function formatDisplay(amount: Amount): string {
  const exact = amount.toString()
  const [whole, fraction = ''] = exact.split('.')
  const trimmed = fraction.replace(/0+$/, '')
  const digits = trimmed.padEnd(2, '0')
  const sign = whole.startsWith('-') ? '-' : ''
  const wholeAbs = whole.replace('-', '')
  const grouped = wholeAbs.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${sign}${grouped}.${digits}`
}

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export function timeAgo(timestamp: number): string {
  const diff = (timestamp - Date.now()) / 1000
  const abs = Math.abs(diff)
  if (abs < 60) return 'just now'
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour')
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), 'day')
  return new Date(timestamp).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })
}
