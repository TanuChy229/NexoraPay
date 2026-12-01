import { useState } from 'react'
import { useAccount } from 'wagmi'
import { useModal } from 'connectkit'
import { Store } from 'lucide-react'
import Header from '@/components/Header'
import BalanceCard from '@/components/BalanceCard'
import ActionButtons from '@/components/ActionButtons'
import History from '@/components/History'
import SendSheet from '@/components/SendSheet'
import ReceiveSheet from '@/components/ReceiveSheet'
import MerchantSheet from '@/components/MerchantSheet'
import { walletConnectEnabled } from '@/config'
import { parsePayRequest } from '@/lib/merchant'
import { formatDisplay } from '@/lib/format'
import { Amount } from '@/onchain-money'
import { USDC_DECIMALS, shortAddress } from '@/lib/arc'

type Panel = 'send' | 'receive' | 'merchant' | 'pay' | null

export default function App() {
  const { isConnected } = useAccount()
  const { setOpen } = useModal()

  // A merchant payment link opens the app with ?pay=<merchant>&amt=<usdc>&ref=<note>.
  const [payRequest] = useState(() => parsePayRequest(window.location.search))
  const [panel, setPanel] = useState<Panel>(payRequest ? 'pay' : null)

  const openPanel = (next: Exclude<Panel, null>) => {
    if (!isConnected) {
      setOpen(true)
      return
    }
    setPanel(next)
  }

  const close = () => {
    if (panel === 'pay' && window.location.search) {
      window.history.replaceState(null, '', window.location.pathname)
    }
    setPanel(null)
  }

  const payPending = Boolean(payRequest) && panel === 'pay' && !isConnected

  return (
    <div className="relative min-h-dvh overflow-x-hidden">
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(60% 45% at 15% 0%, rgba(59,130,246,0.28), transparent 70%), radial-gradient(55% 45% at 100% 20%, rgba(139,92,246,0.26), transparent 70%), radial-gradient(60% 40% at 50% 100%, rgba(20,184,166,0.12), transparent 70%)',
        }}
      />

      <main className="relative mx-auto flex w-full max-w-md flex-col gap-5 px-4 pb-24 pt-6">
        <Header />

        {payRequest && payPending && (
          <section
            className="flex items-center gap-3 rounded-3xl p-4"
            style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.25), rgba(192,38,211,0.18))', border: '1px solid rgba(192,132,252,0.35)' }}
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white/15">
              <Store className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold tabular-nums">
                Pay {formatDisplay(Amount.parse(payRequest.amount, USDC_DECIMALS))} USDC
              </div>
              <div className="mono truncate text-xs" style={{ color: 'var(--muted)' }}>
                to {shortAddress(payRequest.recipient)}
                {payRequest.note ? ` · ${payRequest.note}` : ''}
              </div>
            </div>
            <button
              onClick={() => setOpen(true)}
              className="min-h-11 shrink-0 rounded-full bg-white px-4 text-sm font-semibold text-[#0b1030] transition hover:scale-[1.03]"
            >
              Connect to pay
            </button>
          </section>
        )}

        <BalanceCard />
        <ActionButtons
          onSend={() => openPanel('send')}
          onReceive={() => openPanel('receive')}
          onMerchant={() => openPanel('merchant')}
        />
        <History />
        {!walletConnectEnabled && (
          <p className="text-center text-xs text-pretty" style={{ color: 'var(--subtle)' }}>
            WalletConnect is off until VITE_WALLETCONNECT_PROJECT_ID is set. Browser wallets work now.
          </p>
        )}
      </main>

      <SendSheet open={panel === 'send'} onClose={close} />
      {payRequest && <SendSheet open={panel === 'pay' && isConnected} onClose={close} prefill={payRequest} />}
      <ReceiveSheet open={panel === 'receive'} onClose={close} />
      <MerchantSheet open={panel === 'merchant'} onClose={close} />
    </div>
  )
}
