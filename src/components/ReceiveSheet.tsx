import { useState } from 'react'
import { useAccount } from 'wagmi'
import { QRCodeSVG } from 'qrcode.react'
import { Check, Copy, ExternalLink, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import Sheet from './Sheet'
import { addressUrl } from '@/lib/arc'

const ACCENT = 'linear-gradient(90deg, #14b8a6, #22d3ee)'

interface ReceiveSheetProps {
  open: boolean
  onClose: () => void
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Fallback for contexts where the async clipboard API is blocked (e.g. iframes).
    try {
      const area = document.createElement('textarea')
      area.value = text
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(area)
      return ok
    } catch {
      return false
    }
  }
}

export default function ReceiveSheet({ open, onClose }: ReceiveSheetProps) {
  const { address } = useAccount()
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    if (!address) return
    const ok = await copyText(address)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } else {
      toast.error('Could not copy. Select the address and copy it manually.')
    }
  }

  const share = async () => {
    if (!address) return
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'My Nexora Pay address', text: address })
        return
      } catch (error) {
        if ((error as { name?: string })?.name === 'AbortError') return
      }
    }
    await copy()
    toast.success('Address copied. Paste it anywhere to share.')
  }

  return (
    <Sheet open={open} title="Receive USDC" accent={ACCENT} onClose={onClose}>
      {address && (
        <div className="space-y-4">
          <div className="mx-auto w-fit rounded-3xl bg-white p-4" style={{ boxShadow: '0 0 50px rgba(20,184,166,0.3)' }}>
            <QRCodeSVG value={address} size={200} level="M" bgColor="#ffffff" fgColor="#0b1030" />
          </div>

          <div className="rounded-2xl p-4 text-center glass-inner">
            <div className="text-[11px] font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--muted)' }}>
              Your Arc Testnet address
            </div>
            <div className="mono mt-2 break-all text-sm leading-relaxed select-all">{address}</div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => void copy()}
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-[#04201c] transition hover:scale-[1.02] active:scale-[0.98]"
              style={{ background: 'linear-gradient(135deg, #2dd4bf, #22d3ee)' }}
            >
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? 'Copied' : 'Copy address'}
            </button>
            <button
              onClick={() => void share()}
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl text-sm font-semibold glass transition hover:bg-white/10 active:scale-[0.98]"
            >
              <Share2 className="size-4" /> Share
            </button>
          </div>

          <p className="text-center text-xs text-pretty" style={{ color: 'var(--subtle)' }}>
            Only send USDC on Arc Testnet to this address.{' '}
            <a
              href={addressUrl(address)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold hover:underline"
              style={{ color: 'var(--receive)' }}
            >
              View on explorer <ExternalLink className="size-3" />
            </a>
          </p>
        </div>
      )}
    </Sheet>
  )
}
