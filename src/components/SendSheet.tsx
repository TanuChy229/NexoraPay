import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAccount, useSwitchChain, useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { useQueryClient } from '@tanstack/react-query'
import { erc20Abi } from 'viem'
import { ArrowRight, Check, ExternalLink, Loader2, XCircle, AlertCircle } from 'lucide-react'
import Sheet from './Sheet'
import { Amount, AmountError } from '@/onchain-money'
import { useUsdcBalance } from '@/hooks/useUsdcBalance'
import {
  ARC_CHAIN_ID,
  USDC_ADDRESS,
  USDC_DECIMALS,
  ZERO_ADDRESS,
  normalizeAddress,
  parseOnchainError,
  shortHash,
  txUrl,
} from '@/lib/arc'
import { formatDisplay } from '@/lib/format'
import type { PayRequest } from '@/lib/merchant'

const ACCENT = 'linear-gradient(90deg, #3b82f6, #6366f1)'
const MERCHANT_ACCENT = 'linear-gradient(90deg, #8b5cf6, #d946ef)'

type Step = 'form' | 'review' | 'status'

interface SendSheetProps {
  open: boolean
  onClose: () => void
  /** Merchant payment request: recipient and amount are fixed. */
  prefill?: PayRequest
}

export default function SendSheet({ open, onClose, prefill }: SendSheetProps) {
  const { address, chainId } = useAccount()
  const { switchChain, isPending: switching } = useSwitchChain()
  const { amount: balance } = useUsdcBalance()
  const queryClient = useQueryClient()

  const [step, setStep] = useState<Step>('form')
  const [recipient, setRecipient] = useState(prefill?.recipient ?? '')
  const [amountText, setAmountText] = useState(prefill?.amount ?? '')
  const [touched, setTouched] = useState({ recipient: Boolean(prefill), amount: Boolean(prefill) })
  const locked = Boolean(prefill)
  const [sendError, setSendError] = useState<string | null>(null)

  const { writeContract, data: hash, isPending: awaitingWallet, reset } = useWriteContract()
  const receipt = useWaitForTransactionReceipt({ hash, chainId: ARC_CHAIN_ID })

  const wrongChain = chainId !== ARC_CHAIN_ID

  const recipientCheck = useMemo(() => {
    if (!recipient.trim()) return { value: null, error: 'Enter a recipient address.' }
    const normalized = normalizeAddress(recipient)
    if (!normalized) return { value: null, error: 'That is not a valid wallet address.' }
    if (normalized === ZERO_ADDRESS) return { value: null, error: 'Sending to the zero address would burn your USDC.' }
    if (address && normalized.toLowerCase() === address.toLowerCase()) {
      return { value: null, error: 'That is your own address.' }
    }
    return { value: normalized, error: null }
  }, [recipient, address])

  const amountCheck = useMemo((): { value: Amount | null; error: string | null } => {
    if (!amountText.trim()) return { value: null, error: 'Enter an amount.' }
    let parsed: Amount
    try {
      parsed = Amount.parse(amountText, USDC_DECIMALS)
    } catch (error) {
      if (error instanceof AmountError) return { value: null, error: `Use a valid amount with up to ${USDC_DECIMALS} decimals.` }
      throw error
    }
    if (!parsed.isPositive()) return { value: null, error: 'Amount must be greater than 0.' }
    if (balance) {
      if (parsed.gt(balance)) return { value: null, error: `Insufficient balance. You have ${formatDisplay(balance)} USDC.` }
      if (parsed.eq(balance)) {
        return { value: null, error: 'Keep a little USDC in your wallet to pay the network fee.' }
      }
    }
    return { value: parsed, error: null }
  }, [amountText, balance])

  const canReview = Boolean(recipientCheck.value && amountCheck.value && balance)

  const resetAll = useCallback(() => {
    reset()
    setStep('form')
    setRecipient(prefill?.recipient ?? '')
    setAmountText(prefill?.amount ?? '')
    setTouched({ recipient: Boolean(prefill), amount: Boolean(prefill) })
    setSendError(null)
  }, [reset, prefill])

  const handleClose = useCallback(() => {
    // An in-flight wallet prompt cannot be cancelled from here; keep the state until it resolves.
    if (step === 'status' && (awaitingWallet || receipt.isLoading)) {
      onClose()
      return
    }
    onClose()
    setTimeout(resetAll, 250)
  }, [step, awaitingWallet, receipt.isLoading, onClose, resetAll])

  // Refresh balance and history once the transfer is confirmed.
  const confirmedStatus = receipt.data?.status
  useEffect(() => {
    if (!hash || confirmedStatus !== 'success') return
    void queryClient.invalidateQueries({ queryKey: ['usdc-history'] })
    void queryClient.invalidateQueries({ queryKey: ['readContract'] })
    // The explorer indexes a moment after the block lands; refresh once more.
    const timer = setTimeout(() => void queryClient.invalidateQueries({ queryKey: ['usdc-history'] }), 5000)
    return () => clearTimeout(timer)
  }, [hash, confirmedStatus, queryClient])

  const submit = () => {
    if (!recipientCheck.value || !amountCheck.value) return
    setSendError(null)
    setStep('status')
    writeContract(
      {
        address: USDC_ADDRESS,
        abi: erc20Abi,
        functionName: 'transfer',
        args: [recipientCheck.value, amountCheck.value.raw],
        chainId: ARC_CHAIN_ID,
      },
      {
        onError: (error) => {
          const parsed = parseOnchainError(error)
          setSendError(parsed.message)
          setStep('review')
          reset()
        },
      },
    )
  }

  const reverted = confirmedStatus === 'reverted'
  const confirmed = confirmedStatus === 'success'
  const receiptFailed = receipt.isError

  return (
    <Sheet open={open} title={locked ? 'Pay merchant' : 'Send USDC'} accent={locked ? MERCHANT_ACCENT : ACCENT} onClose={handleClose}>
      {step === 'form' && (
        <div className="space-y-4">
          {prefill?.note && (
            <div className="rounded-2xl p-3 text-sm glass-inner">
              <span style={{ color: 'var(--muted)' }}>For: </span>
              <span className="font-medium">{prefill.note}</span>
            </div>
          )}
          <Field label={locked ? 'Merchant address' : 'Recipient address'} error={touched.recipient ? recipientCheck.error : null}>
            <input
              value={recipient}
              readOnly={locked}
              onChange={(e) => setRecipient(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, recipient: true }))}
              placeholder="0x…"
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              className="mono w-full bg-transparent text-sm outline-none placeholder:text-white/25"
            />
          </Field>

          <Field label="Amount" error={touched.amount ? amountCheck.error : null}>
            <div className="flex items-baseline gap-2">
              <input
                inputMode="decimal"
                readOnly={locked}
                value={amountText}
                onChange={(e) => {
                  const v = e.target.value.replace(/,/g, '.')
                  if (v === '' || /^\d*\.?\d*$/.test(v)) setAmountText(v)
                }}
                onBlur={() => setTouched((t) => ({ ...t, amount: true }))}
                placeholder="0.00"
                className="display w-full bg-transparent text-4xl font-bold tabular-nums outline-none placeholder:text-white/20"
              />
              <span className="text-sm font-medium" style={{ color: 'var(--muted)' }}>
                USDC
              </span>
            </div>
            <div className="mt-2 text-xs tabular-nums" style={{ color: 'var(--subtle)' }}>
              {balance ? `Available: ${formatDisplay(balance)} USDC` : 'Loading balance…'}
            </div>
          </Field>

          <PrimaryButton
            disabled={!canReview}
            onClick={() => {
              setTouched({ recipient: true, amount: true })
              if (canReview) setStep('review')
            }}
            color="linear-gradient(135deg, #3b82f6, #6366f1)"
          >
            Review payment <ArrowRight className="size-4" />
          </PrimaryButton>
          {!canReview && (touched.recipient || touched.amount) && (
            <p className="text-center text-xs" style={{ color: 'var(--subtle)' }}>
              Complete both fields to continue.
            </p>
          )}
        </div>
      )}

      {step === 'review' && recipientCheck.value && amountCheck.value && (
        <div className="space-y-4">
          <div className="rounded-2xl p-5 text-center glass-inner">
            <div className="text-xs font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--muted)' }}>
              You are sending
            </div>
            <div className="display mt-1 text-4xl font-bold tabular-nums">{formatDisplay(amountCheck.value)}</div>
            <div className="text-sm" style={{ color: 'var(--muted)' }}>
              USDC
            </div>
          </div>

          <div className="space-y-3 rounded-2xl p-4 text-sm glass-inner">
            <Row label={locked ? 'Merchant' : 'To'}>
              <span className="mono break-all text-right text-xs">{recipientCheck.value}</span>
            </Row>
            {prefill?.note && <Row label="For">{prefill.note}</Row>}
            <Row label="Network">Arc Testnet</Row>
            <Row label="Network fee">Paid in USDC, shown in your wallet</Row>
          </div>

          {sendError && <Notice tone="danger">{sendError}</Notice>}

          {wrongChain ? (
            <PrimaryButton
              onClick={() => switchChain({ chainId: ARC_CHAIN_ID })}
              disabled={switching}
              color="linear-gradient(135deg, #f59e0b, #d97706)"
            >
              {switching && <Loader2 className="size-4 animate-spin" />} Switch to Arc Testnet
            </PrimaryButton>
          ) : (
            <PrimaryButton onClick={submit} color="linear-gradient(135deg, #3b82f6, #6366f1)">
              {locked ? 'Confirm and pay' : 'Confirm and send'}
            </PrimaryButton>
          )}
          <button
            onClick={() => {
              setSendError(null)
              setStep('form')
            }}
            className="min-h-11 w-full rounded-2xl text-sm font-semibold transition hover:bg-white/5"
            style={{ color: 'var(--muted)' }}
          >
            Edit details
          </button>
        </div>
      )}

      {step === 'status' && (
        <div className="space-y-5 py-2 text-center">
          <StatusIcon confirmed={confirmed} failed={reverted || receiptFailed} />
          <div>
            <div className="display text-xl font-bold">
              {confirmed
                ? 'Payment confirmed'
                : reverted
                  ? 'Payment failed'
                  : receiptFailed
                    ? 'Could not confirm yet'
                    : hash
                      ? 'Confirming onchain…'
                      : 'Confirm in your wallet…'}
            </div>
            <p className="mx-auto mt-1 max-w-xs text-sm text-pretty" style={{ color: 'var(--muted)' }}>
              {confirmed
                ? `${amountCheck.value ? formatDisplay(amountCheck.value) : ''} USDC was sent on Arc Testnet.`
                : reverted
                  ? 'The transaction was reverted onchain. No USDC was moved.'
                  : receiptFailed
                    ? 'The transaction was submitted, but its status could not be read. Check the explorer.'
                    : hash
                      ? 'Your transaction was submitted. Waiting for the network to confirm it.'
                      : 'Approve the transfer in your wallet to continue.'}
            </p>
          </div>

          {hash && (
            <div className="space-y-2 rounded-2xl p-4 text-left glass-inner">
              <div className="text-[11px] font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--subtle)' }}>
                Transaction hash
              </div>
              <div className="mono break-all text-xs" title={hash}>
                {shortHash(hash)}
              </div>
              <a
                href={txUrl(hash)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                style={{ color: 'var(--blue)' }}
              >
                View on Arc explorer <ExternalLink className="size-3" />
              </a>
            </div>
          )}

          {(confirmed || reverted) && (
            <div className="flex gap-3">
              <button
                onClick={resetAll}
                className="min-h-12 flex-1 rounded-2xl text-sm font-semibold glass transition hover:bg-white/10"
              >
                {confirmed ? 'Send another' : 'Try again'}
              </button>
              <button
                onClick={handleClose}
                className="min-h-12 flex-1 rounded-2xl bg-white text-sm font-semibold text-[#0b1030] transition hover:scale-[1.02]"
              >
                Done
              </button>
            </div>
          )}
        </div>
      )}
    </Sheet>
  )
}

function StatusIcon({ confirmed, failed }: { confirmed: boolean; failed: boolean }) {
  if (confirmed) {
    return (
      <div className="mx-auto flex size-16 items-center justify-center rounded-full" style={{ background: 'rgba(52,211,153,0.15)' }}>
        <Check className="size-8" style={{ color: 'var(--success)' }} />
      </div>
    )
  }
  if (failed) {
    return (
      <div className="mx-auto flex size-16 items-center justify-center rounded-full" style={{ background: 'rgba(248,113,113,0.15)' }}>
        <XCircle className="size-8" style={{ color: 'var(--danger)' }} />
      </div>
    )
  }
  return (
    <div className="mx-auto flex size-16 items-center justify-center rounded-full" style={{ background: 'rgba(79,139,255,0.15)' }}>
      <Loader2 className="size-8 animate-spin" style={{ color: 'var(--blue)' }} />
    </div>
  )
}

function Field({ label, error, children }: { label: string; error: string | null; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--muted)' }}>
        {label}
      </label>
      <div
        className="rounded-2xl p-4 transition focus-within:ring-2 focus-within:ring-blue-400/50 glass-inner"
        style={error ? { borderColor: 'rgba(248,113,113,0.5)' } : undefined}
      >
        {children}
      </div>
      {error && (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs" style={{ color: 'var(--danger)' }}>
          <AlertCircle className="size-3.5 shrink-0" /> {error}
        </p>
      )}
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span style={{ color: 'var(--muted)' }}>{label}</span>
      <span className="text-right font-medium">{children}</span>
    </div>
  )
}

function Notice({ tone, children }: { tone: 'danger'; children: React.ReactNode }) {
  return (
    <div
      className="flex items-start gap-2 rounded-2xl p-3 text-sm"
      style={{ background: tone === 'danger' ? 'rgba(248,113,113,0.12)' : undefined, color: 'var(--danger)' }}
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" /> {children}
    </div>
  )
}

function PrimaryButton({
  children,
  color,
  disabled,
  onClick,
}: {
  children: React.ReactNode
  color: string
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-white transition hover:scale-[1.01] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100"
      style={{ background: color, boxShadow: disabled ? 'none' : '0 10px 30px rgba(79,100,255,0.35)' }}
    >
      {children}
    </button>
  )
}
