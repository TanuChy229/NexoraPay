import { useAccount, useSwitchChain } from 'wagmi'
import { ConnectKitButton } from 'connectkit'
import { TokenUSDC } from '@web3icons/react'
import { AlertTriangle, ExternalLink, Loader2 } from 'lucide-react'
import { useUsdcBalance } from '@/hooks/useUsdcBalance'
import { ARC_CHAIN_ID } from '@/lib/arc'
import { formatDisplay } from '@/lib/format'

export default function BalanceCard() {
  const { isConnected, chainId } = useAccount()
  const { switchChain, isPending: switching } = useSwitchChain()
  const { amount, isLoading, isError } = useUsdcBalance()
  const wrongChain = isConnected && chainId !== ARC_CHAIN_ID

  return (
    <section
      className="relative overflow-hidden rounded-[28px] p-6"
      style={{
        background:
          'radial-gradient(120% 140% at 0% 0%, rgba(79,139,255,0.35), transparent 55%), radial-gradient(110% 120% at 100% 100%, rgba(139,92,246,0.40), transparent 55%), linear-gradient(160deg, #141b4d, #0c1236)',
        border: '1px solid rgba(255,255,255,0.12)',
        boxShadow: '0 24px 60px rgba(30,40,140,0.35), inset 0 1px 0 rgba(255,255,255,0.12)',
      }}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--muted)' }}>
          USDC Balance
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold">
          <span className="size-1.5 rounded-full" style={{ background: 'var(--success)' }} />
          Arc Testnet
        </span>
      </div>

      <div className="mt-5 flex items-center gap-3">
        <TokenUSDC variant="branded" size={36} />
        {isConnected ? (
          isLoading ? (
            <div className="nx-skeleton h-11 w-44 rounded-xl" />
          ) : amount ? (
            <div className="flex items-baseline gap-2">
              <span className="display text-5xl font-bold tabular-nums">{formatDisplay(amount)}</span>
              <span className="text-lg font-medium" style={{ color: 'var(--muted)' }}>
                USDC
              </span>
            </div>
          ) : (
            <span className="text-sm" style={{ color: 'var(--danger)' }}>
              {isError ? 'Balance unavailable. Retrying…' : '—'}
            </span>
          )
        ) : (
          <span className="display text-3xl font-bold" style={{ color: 'var(--muted)' }}>
            Connect a wallet
          </span>
        )}
      </div>

      {!isConnected && (
        <div className="mt-5">
          <ConnectKitButton.Custom>
            {({ show }) => (
              <button
                onClick={show}
                className="min-h-11 rounded-full bg-white px-5 text-sm font-semibold text-[#0b1030] transition hover:scale-[1.03] active:scale-[0.98]"
              >
                Connect wallet
              </button>
            )}
          </ConnectKitButton.Custom>
        </div>
      )}

      {wrongChain && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-400/10 p-3 text-sm text-amber-200">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0" /> Your wallet is on another network.
          </span>
          <button
            onClick={() => switchChain({ chainId: ARC_CHAIN_ID })}
            disabled={switching}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-amber-300 px-3.5 text-xs font-semibold text-[#2b1d00] disabled:opacity-60"
          >
            {switching && <Loader2 className="size-3.5 animate-spin" />} Switch to Arc Testnet
          </button>
        </div>
      )}

      {isConnected && amount?.isZero() && (
        <a
          href="https://faucet.circle.com"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold underline-offset-4 hover:underline"
          style={{ color: 'var(--blue)' }}
        >
          Get free test USDC <ExternalLink className="size-3" />
        </a>
      )}
    </section>
  )
}
