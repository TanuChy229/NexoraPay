import { useState } from 'react'
import { useAccount } from 'wagmi'
import { ArrowDownLeft, ArrowUpRight, ExternalLink, History as HistoryIcon } from 'lucide-react'
import { motion } from 'framer-motion'
import { useHistory } from '@/hooks/useHistory'
import { Amount } from '@/onchain-money'
import { formatDisplay, timeAgo } from '@/lib/format'
import { shortAddress, txUrl } from '@/lib/arc'

const PAGE = 6

export default function History() {
  const { isConnected } = useAccount()
  const { data, isLoading, isError, refetch } = useHistory()
  const [visible, setVisible] = useState(PAGE)

  return (
    <section className="rounded-3xl p-5 glass">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="display text-lg font-bold">Transaction history</h2>
        <HistoryIcon className="size-4" style={{ color: 'var(--subtle)' }} />
      </div>

      {!isConnected ? (
        <Empty text="Connect your wallet to see your USDC activity." />
      ) : isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="nx-skeleton h-14 rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="py-6 text-center text-sm" style={{ color: 'var(--muted)' }}>
          Could not load activity from the explorer.{' '}
          <button onClick={() => void refetch()} className="font-semibold underline" style={{ color: 'var(--blue)' }}>
            Retry
          </button>
        </div>
      ) : !data || data.length === 0 ? (
        <Empty text="No USDC transactions yet. Payments you send or receive will appear here." />
      ) : (
        <>
          <ul className="divide-y divide-white/5">
            {data.slice(0, visible).map((item, index) => {
              const incoming = item.direction === 'in'
              return (
                <motion.li
                  key={item.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index, 6) * 0.04 }}
                >
                  <a
                    href={txUrl(item.hash)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="-mx-2 flex min-h-14 items-center gap-3 rounded-2xl px-2 py-3 transition hover:bg-white/5"
                  >
                    <span
                      className="flex size-10 shrink-0 items-center justify-center rounded-full"
                      style={{
                        background: incoming ? 'rgba(20,184,166,0.15)' : 'rgba(79,139,255,0.15)',
                        color: incoming ? 'var(--receive)' : 'var(--blue)',
                      }}
                    >
                      {incoming ? <ArrowDownLeft className="size-5" /> : <ArrowUpRight className="size-5" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{incoming ? 'Received' : 'Sent'}</span>
                      <span className="mono block truncate text-xs" style={{ color: 'var(--subtle)' }}>
                        {incoming ? 'from' : 'to'} {shortAddress(item.counterparty)}
                      </span>
                    </span>
                    <span className="text-right">
                      <span
                        className="block text-sm font-semibold tabular-nums"
                        style={{ color: incoming ? 'var(--success)' : 'var(--ink)' }}
                      >
                        {incoming ? '+' : '-'}
                        {formatDisplay(Amount.fromRaw(item.raw, item.decimals))}
                      </span>
                      <span className="flex items-center justify-end gap-1 text-xs" style={{ color: 'var(--subtle)' }}>
                        {timeAgo(item.timestamp)} <ExternalLink className="size-3" />
                      </span>
                    </span>
                  </a>
                </motion.li>
              )
            })}
          </ul>
          {visible < data.length && (
            <button
              onClick={() => setVisible((v) => v + PAGE)}
              className="mt-2 min-h-11 w-full rounded-2xl text-sm font-semibold transition hover:bg-white/5"
              style={{ color: 'var(--muted)' }}
            >
              Show more
            </button>
          )}
        </>
      )}
    </section>
  )
}

function Empty({ text }: { text: string }) {
  return (
    <p className="py-8 text-center text-sm text-pretty" style={{ color: 'var(--muted)' }}>
      {text}
    </p>
  )
}
