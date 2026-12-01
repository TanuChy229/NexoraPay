import { useEffect, useMemo, useState } from 'react'
import { useAccount } from 'wagmi'
import { QRCodeSVG } from 'qrcode.react'
import { AlertCircle, Check, Copy, ExternalLink, Loader2, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import Sheet from './Sheet'
import { Amount, AmountError } from '@/onchain-money'
import { useHistory } from '@/hooks/useHistory'
import { USDC_DECIMALS, shortAddress, txUrl } from '@/lib/arc'
import { formatDisplay } from '@/lib/format'
import { NOTE_MAX, buildPayPath } from '@/lib/merchant'
import { getShareBase } from '@/lib/share'

const ACCENT = 'linear-gradient(90deg, #8b5cf6, #d946ef)'
const BUTTON = 'linear-gradient(135deg, #8b5cf6, #c026d3)'

interface Request {
  amount: Amount
  amountText: string
  note: string
  createdAt: number
  /** Transfers that already existed when the request was created; they cannot settle it. */
  baseline: Set<string>
}

interface MerchantSheetProps {
  open: boolean
  onClose: () => void
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export default function MerchantSheet({ open, onClose }: MerchantSheetProps) {
  const { address } = useAccount()
  const { data: history, refetch } = useHistory()

  const [amountText, setAmountText] = useState('')
  const [note, setNote] = useState('')
  const [touched, setTouched] = useState(false)
  const [request, setRequest] = useState<Request | null>(null)
  const [shareBase, setShareBase] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  // Resolve the share base once, ahead of any click (clipboard and share need a live user gesture).
  useEffect(() => {
    let cancelled = false
    void getShareBase().then((base) => {
      if (!cancelled) setShareBase(base)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const amountCheck = useMemo((): { value: Amount | null; error: string | null } => {
    if (!amountText.trim()) return { value: null, error: 'Enter the amount to request.' }
    try {
      const parsed = Amount.parse(amountText, USDC_DECIMALS)
      if (!parsed.isPositive()) return { value: null, error: 'Amount must be greater than 0.' }
      return { value: parsed, error: null }
    } catch (error) {
      if (error instanceof AmountError) return { value: null, error: `Use a valid amount with up to ${USDC_DECIMALS} decimals.` }
      throw error
    }
  }, [amountText])

  const link = useMemo(() => {
    if (!request || !address || !shareBase) return null
    return shareBase + buildPayPath({ recipient: address, amount: request.amountText, note: request.note })
  }, [request, address, shareBase])

  // A real incoming USDC transfer of exactly the requested amount, made after the request was created.
  const settled = useMemo(() => {
    if (!request || !history) return null
    return (
      history.find(
        (item) =>
          item.direction === 'in' &&
          !request.baseline.has(item.id) &&
          item.timestamp >= request.createdAt - 60_000 &&
          item.raw === request.amount.raw,
      ) ?? null
    )
  }, [request, history])

  // While waiting, check the chain explorer more often.
  const waiting = Boolean(request) && !settled
  useEffect(() => {
    if (!open || !waiting) return
    const timer = setInterval(() => void refetch(), 5000)
    return () => clearInterval(timer)
  }, [open, waiting, refetch])

  const create = () => {
    setTouched(true)
    if (!amountCheck.value) return
    setRequest({
      amount: amountCheck.value,
      amountText: amountCheck.value.toString(),
      note: note.trim(),
      createdAt: Date.now(),
      baseline: new Set((history ?? []).map((h) => h.id)),
    })
  }

  const newRequest = () => {
    setRequest(null)
    setAmountText('')
    setNote('')
    setTouched(false)
  }

  const copyLink = async () => {
    if (!link) return
    if (await copyText(link)) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } else {
      toast.error('Could not copy. Select the link and copy it manually.')
    }
  }

  const shareLink = async () => {
    if (!link || !request) return
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Nexora Pay payment request',
          text: `Pay ${formatDisplay(request.amount)} USDC`,
          url: link,
        })
        return
      } catch (error) {
        if ((error as { name?: string })?.name === 'AbortError') return
      }
    }
    await copyLink()
  }

  return (
    <Sheet open={open} title="Merchant payment" accent={ACCENT} onClose={onClose}>
      {!request ? (
        <div className="space-y-4">
          <p className="text-sm text-pretty" style={{ color: 'var(--muted)' }}>
            Request a fixed USDC amount. Customers scan the QR code or open the link, review it, and pay you directly on Arc Testnet.
          </p>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--muted)' }}>
              Amount
            </label>
            <div className="rounded-2xl p-4 transition focus-within:ring-2 focus-within:ring-fuchsia-400/50 glass-inner">
              <div className="flex items-baseline gap-2">
                <input
                  inputMode="decimal"
                  value={amountText}
                  onChange={(e) => {
                    const v = e.target.value.replace(/,/g, '.')
                    if (v === '' || /^\d*\.?\d*$/.test(v)) setAmountText(v)
                  }}
                  placeholder="0.00"
                  className="display w-full bg-transparent text-4xl font-bold tabular-nums outline-none placeholder:text-white/20"
                />
                <span className="text-sm font-medium" style={{ color: 'var(--muted)' }}>
                  USDC
                </span>
              </div>
            </div>
            {touched && amountCheck.error && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs" style={{ color: 'var(--danger)' }}>
                <AlertCircle className="size-3.5 shrink-0" /> {amountCheck.error}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--muted)' }}>
              Note (optional)
            </label>
            <div className="rounded-2xl p-4 transition focus-within:ring-2 focus-within:ring-fuchsia-400/50 glass-inner">
              <input
                value={note}
                maxLength={NOTE_MAX}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Order #1042, Coffee, Invoice…"
                className="w-full bg-transparent text-sm outline-none placeholder:text-white/25"
              />
            </div>
          </div>

          <button
            onClick={create}
            disabled={!address}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-white transition hover:scale-[1.01] active:scale-[0.99] disabled:opacity-40"
            style={{ background: BUTTON, boxShadow: '0 10px 30px rgba(168,85,247,0.35)' }}
          >
            Create payment request
          </button>
          <p className="text-center text-xs" style={{ color: 'var(--subtle)' }}>
            Funds go to {address ? shortAddress(address) : 'your connected wallet'}.
          </p>
        </div>
      ) : (
        <div className="space-y-4 text-center">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--muted)' }}>
              Requesting
            </div>
            <div className="display text-4xl font-bold tabular-nums">{formatDisplay(request.amount)}</div>
            <div className="text-sm" style={{ color: 'var(--muted)' }}>
              USDC{request.note ? ` · ${request.note}` : ''}
            </div>
          </div>

          {settled ? (
            <div className="rounded-2xl p-5 glass-inner" style={{ borderColor: 'rgba(52,211,153,0.4)' }}>
              <div className="mx-auto flex size-14 items-center justify-center rounded-full" style={{ background: 'rgba(52,211,153,0.15)' }}>
                <Check className="size-7" style={{ color: 'var(--success)' }} />
              </div>
              <div className="display mt-3 text-xl font-bold">Payment received</div>
              <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
                {formatDisplay(request.amount)} USDC from <span className="mono">{shortAddress(settled.counterparty)}</span>
              </p>
              <a
                href={txUrl(settled.hash)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                style={{ color: 'var(--blue)' }}
              >
                View on Arc explorer <ExternalLink className="size-3" />
              </a>
            </div>
          ) : (
            <>
              <div className="mx-auto w-fit rounded-3xl bg-white p-4" style={{ boxShadow: '0 0 50px rgba(168,85,247,0.35)' }}>
                {link ? (
                  <QRCodeSVG value={link} size={200} level="M" bgColor="#ffffff" fgColor="#0b1030" />
                ) : (
                  <div className="nx-skeleton size-[200px] rounded-xl" />
                )}
              </div>
              <p className="inline-flex items-center gap-2 text-sm" style={{ color: 'var(--muted)' }}>
                <Loader2 className="size-4 animate-spin" /> Waiting for payment…
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => void copyLink()}
                  disabled={!link}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-white transition hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40"
                  style={{ background: BUTTON }}
                >
                  {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                  {copied ? 'Copied' : 'Copy link'}
                </button>
                <button
                  onClick={() => void shareLink()}
                  disabled={!link}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-2xl text-sm font-semibold glass transition hover:bg-white/10 active:scale-[0.98] disabled:opacity-40"
                >
                  <Share2 className="size-4" /> Share
                </button>
              </div>
            </>
          )}

          <button
            onClick={newRequest}
            className="min-h-11 w-full rounded-2xl text-sm font-semibold transition hover:bg-white/5"
            style={{ color: 'var(--muted)' }}
          >
            {settled ? 'New request' : 'Cancel request'}
          </button>
        </div>
      )}
    </Sheet>
  )
}
