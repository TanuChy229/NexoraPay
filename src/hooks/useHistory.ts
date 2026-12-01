import { useQuery } from '@tanstack/react-query'
import { useAccount } from 'wagmi'
import { ARC_CHAIN } from '@/lib/arc'
import { USDC_ADDRESS, USDC_DECIMALS } from '@/lib/arc'

export interface HistoryItem {
  id: string
  hash: string
  direction: 'in' | 'out'
  counterparty: string
  raw: bigint
  decimals: number
  timestamp: number
}

interface ExplorerTransfer {
  transaction_hash: string
  log_index: number
  timestamp: string
  from: { hash: string }
  to: { hash: string }
  token: { address_hash: string; decimals: string | null }
  total: { value: string; decimals: string | null }
}

/** Real USDC transfers for the connected wallet, read from the Arc Testnet explorer API. */
export function useHistory() {
  const { address } = useAccount()

  return useQuery({
    queryKey: ['usdc-history', address],
    enabled: Boolean(address),
    refetchInterval: 15_000,
    queryFn: async (): Promise<HistoryItem[]> => {
      const url = `${ARC_CHAIN.explorerBase}/api/v2/addresses/${address}/token-transfers?type=ERC-20&token=${USDC_ADDRESS}`
      const res = await fetch(url)
      if (!res.ok) throw new Error(`Explorer responded with ${res.status}`)
      const json = (await res.json()) as { items?: ExplorerTransfer[] }
      const me = address!.toLowerCase()

      return (json.items ?? [])
        .filter((t) => t.token.address_hash.toLowerCase() === USDC_ADDRESS.toLowerCase())
        .map((t): HistoryItem => {
          const outgoing = t.from.hash.toLowerCase() === me
          return {
            id: `${t.transaction_hash}-${t.log_index}`,
            hash: t.transaction_hash,
            direction: outgoing ? 'out' : 'in',
            counterparty: outgoing ? t.to.hash : t.from.hash,
            raw: BigInt(t.total.value),
            decimals: Number(t.total.decimals ?? t.token.decimals ?? USDC_DECIMALS),
            timestamp: new Date(t.timestamp).getTime(),
          }
        })
    },
  })
}
