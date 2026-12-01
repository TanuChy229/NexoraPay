import { ConnectKitButton } from 'connectkit'
import { Wallet } from 'lucide-react'
import Logo from './Logo'
import { shortAddress } from '@/lib/arc'

export default function Header() {
  return (
    <header className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Logo size={44} />
        <div className="leading-tight">
          <div className="display text-xl font-bold">Nexora Pay</div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--subtle)' }}>
            Arc Testnet
          </div>
        </div>
      </div>

      <ConnectKitButton.Custom>
        {({ isConnected, isConnecting, show, address }) => (
          <button
            onClick={show}
            className="glass inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition hover:bg-white/10 active:scale-[0.97]"
          >
            <Wallet className="size-4" style={{ color: 'var(--blue)' }} />
            {isConnected && address ? (
              <span className="mono tabular-nums">{shortAddress(address)}</span>
            ) : isConnecting ? (
              'Connecting…'
            ) : (
              'Connect'
            )}
          </button>
        )}
      </ConnectKitButton.Custom>
    </header>
  )
}
