import { motion } from 'framer-motion'
import { ArrowDownLeft, ArrowUpRight, Store } from 'lucide-react'

interface ActionButtonsProps {
  onSend: () => void
  onReceive: () => void
  onMerchant: () => void
}

export default function ActionButtons({ onSend, onReceive, onMerchant }: ActionButtonsProps) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <ActionButton
        label="Send"
        hint="Pay any wallet"
        gradient="linear-gradient(145deg, #3b82f6, #4f46e5)"
        glow="rgba(79,100,255,0.45)"
        icon={<ArrowUpRight className="size-6" />}
        onClick={onSend}
      />
      <ActionButton
        label="Receive"
        hint="Share your address"
        gradient="linear-gradient(145deg, #14b8a6, #0891b2)"
        glow="rgba(20,184,166,0.4)"
        icon={<ArrowDownLeft className="size-6" />}
        onClick={onReceive}
      />
      <ActionButton
        wide
        label="Merchant"
        hint="Request a payment by QR or link"
        gradient="linear-gradient(145deg, #8b5cf6, #c026d3)"
        glow="rgba(168,85,247,0.42)"
        icon={<Store className="size-6" />}
        onClick={onMerchant}
      />
    </div>
  )
}

function ActionButton({
  label,
  hint,
  gradient,
  glow,
  icon,
  onClick,
  wide,
}: {
  wide?: boolean
  label: string
  hint: string
  gradient: string
  glow: string
  icon: React.ReactNode
  onClick: () => void
}) {
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ y: -4, scale: 1.02, boxShadow: `0 20px 44px ${glow}` }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 400, damping: 26 }}
      className={`group relative flex overflow-hidden rounded-3xl p-5 text-left text-white ${
        wide ? 'col-span-2 min-h-[88px] flex-row items-center gap-4' : 'min-h-[140px] flex-col justify-between'
      }`}
      style={{ background: gradient, boxShadow: `0 12px 30px ${glow}`, border: '1px solid rgba(255,255,255,0.18)' }}
    >
      <div
        className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-white/15 blur-2xl transition-opacity group-hover:opacity-100"
        style={{ opacity: 0.6 }}
      />
      <span className="flex size-12 items-center justify-center rounded-2xl bg-white/20 transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
        {icon}
      </span>
      <span>
        <span className="display block text-2xl font-bold">{label}</span>
        <span className="text-xs font-medium text-white/75">{hint}</span>
      </span>
    </motion.button>
  )
}
