interface LogoProps {
  size?: number
}

/** Animated circular Nexora mark: orbiting gradient ring, counter-rotating dashed ring, glowing core. */
export default function Logo({ size = 44 }: LogoProps) {
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-hidden="true">
      <div
        className="nx-pulse absolute inset-[-25%] rounded-full blur-xl"
        style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.55), transparent 70%)' }}
      />
      <div
        className="nx-spin-slow absolute inset-0 rounded-full"
        style={{
          background: 'conic-gradient(from 0deg, #3b82f6, #8b5cf6, #14b8a6, #3b82f6)',
          WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px))',
          mask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px))',
        }}
      />
      <div
        className="nx-spin-rev absolute rounded-full border border-dashed border-white/25"
        style={{ inset: size * 0.14 }}
      />
      <div
        className="absolute flex items-center justify-center rounded-full"
        style={{
          inset: size * 0.26,
          background: 'linear-gradient(135deg, #4f8bff, #8b5cf6)',
          boxShadow: '0 0 18px rgba(99,102,241,0.7), inset 0 1px 0 rgba(255,255,255,0.4)',
        }}
      >
        <svg viewBox="0 0 24 24" width={size * 0.3} height={size * 0.3} fill="none">
          <path d="M6 18V6l12 12V6" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  )
}
