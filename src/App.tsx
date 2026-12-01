import { useState } from 'react'
import { useAccount } from 'wagmi'
import { useModal } from 'connectkit'
import Header from '@/components/Header'
import BalanceCard from '@/components/BalanceCard'
import ActionButtons from '@/components/ActionButtons'
import History from '@/components/History'
import SendSheet from '@/components/SendSheet'
import ReceiveSheet from '@/components/ReceiveSheet'
import { walletConnectEnabled } from '@/config'

type Panel = 'send' | 'receive' | null

export default function App() {
  const { isConnected } = useAccount()
  const { setOpen } = useModal()
  const [panel, setPanel] = useState<Panel>(null)

  const openPanel = (next: Exclude<Panel, null>) => {
    if (!isConnected) {
      setOpen(true)
      return
    }
    setPanel(next)
  }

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
        <BalanceCard />
        <ActionButtons onSend={() => openPanel('send')} onReceive={() => openPanel('receive')} />
        <History />
        {!walletConnectEnabled && (
          <p className="text-center text-xs text-pretty" style={{ color: 'var(--subtle)' }}>
            WalletConnect is off until VITE_WALLETCONNECT_PROJECT_ID is set. Browser wallets work now.
          </p>
        )}
      </main>

      <SendSheet open={panel === 'send'} onClose={() => setPanel(null)} />
      <ReceiveSheet open={panel === 'receive'} onClose={() => setPanel(null)} />
    </div>
  )
}
