import { arcTestnet } from 'viem/chains'
import { getAddress, isAddress, type Address } from 'viem'
import { getUsdc, requireChain, buildTxExplorerUrl, buildAddressExplorerUrl } from '@/onchain-facts'
import { usdcDecimalsFor } from '@/onchain-money'

export const ARC_CHAIN_ID = arcTestnet.id
export const ARC_CHAIN = requireChain(ARC_CHAIN_ID)

const usdcFact = getUsdc(ARC_CHAIN_ID)
if (!usdcFact) throw new Error('USDC is not registered for Arc Testnet')

export const USDC_ADDRESS = usdcFact.address as Address
export const USDC_DECIMALS = usdcDecimalsFor(ARC_CHAIN_ID)

export const txUrl = (hash: string) => buildTxExplorerUrl(ARC_CHAIN_ID, hash)
export const addressUrl = (address: string) => buildAddressExplorerUrl(ARC_CHAIN_ID, address)

export const shortAddress = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`
export const shortHash = (hash: string) => `${hash.slice(0, 10)}…${hash.slice(-6)}`

export const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000'

export function normalizeAddress(value: string): Address | null {
  const trimmed = value.trim()
  if (!isAddress(trimmed, { strict: false })) return null
  return getAddress(trimmed.toLowerCase())
}

export function parseOnchainError(error: unknown): { message: string; cancelled: boolean } {
  const e = error as { message?: string; shortMessage?: string; code?: number; cause?: { code?: number } } | null
  const text = `${e?.shortMessage ?? ''} ${e?.message ?? ''}`.toLowerCase()
  if (e?.code === 4001 || e?.cause?.code === 4001 || text.includes('user rejected') || text.includes('user denied')) {
    return { message: 'Transaction cancelled in your wallet.', cancelled: true }
  }
  if (text.includes('insufficient funds') || text.includes('exceeds balance') || text.includes('transfer amount exceeds')) {
    return { message: 'Insufficient USDC to cover the amount and network fee.', cancelled: false }
  }
  if (text.includes('chain') && (text.includes('mismatch') || text.includes('switch'))) {
    return { message: 'Switch your wallet to Arc Testnet and try again.', cancelled: false }
  }
  if (text.includes('reverted')) {
    return { message: 'The transaction was reverted onchain. Please review the details and try again.', cancelled: false }
  }
  if (text.includes('network') || text.includes('timeout') || text.includes('fetch')) {
    return { message: 'Network issue. Check your connection and try again.', cancelled: false }
  }
  return { message: 'Something went wrong sending your payment. Please try again.', cancelled: false }
}
