import type { Address } from 'viem'
import { Amount, AmountError } from '@/onchain-money'
import { USDC_DECIMALS, normalizeAddress, ZERO_ADDRESS } from '@/lib/arc'

export interface PayRequest {
  recipient: Address
  /** Decimal USDC string, e.g. "12.50" */
  amount: string
  note: string
}

export const NOTE_MAX = 60

/** Parse a merchant payment link query string. Returns null when it is missing or invalid. */
export function parsePayRequest(search: string): PayRequest | null {
  const params = new URLSearchParams(search)
  const pay = params.get('pay')
  const amt = params.get('amt')
  if (!pay || !amt) return null

  const recipient = normalizeAddress(pay)
  if (!recipient || recipient === ZERO_ADDRESS) return null

  try {
    const parsed = Amount.parse(amt, USDC_DECIMALS)
    if (!parsed.isPositive()) return null
  } catch (error) {
    if (error instanceof AmountError) return null
    throw error
  }

  const note = (params.get('ref') ?? '').slice(0, NOTE_MAX)
  return { recipient, amount: amt, note }
}

/** Path + query for a payment request. Public data only: merchant address, amount, optional note. */
export function buildPayPath(request: PayRequest): string {
  const params = new URLSearchParams({ pay: request.recipient, amt: request.amount })
  if (request.note.trim()) params.set('ref', request.note.trim().slice(0, NOTE_MAX))
  return `/?${params.toString()}`
}
