import { useAccount, useReadContract } from 'wagmi'
import { erc20Abi } from 'viem'
import { Amount } from '@/onchain-money'
import { ARC_CHAIN_ID, USDC_ADDRESS, USDC_DECIMALS } from '@/lib/arc'

/** Live USDC balance (ERC-20 view, 6 decimals) of the connected wallet on Arc Testnet. */
export function useUsdcBalance() {
  const { address } = useAccount()
  const query = useReadContract({
    address: USDC_ADDRESS,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    chainId: ARC_CHAIN_ID,
    query: { enabled: Boolean(address), refetchInterval: 10_000 },
  })

  const amount = query.data !== undefined ? Amount.fromRaw(query.data, USDC_DECIMALS) : undefined

  return {
    amount,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  }
}
