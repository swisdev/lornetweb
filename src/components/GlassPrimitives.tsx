import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  Shield,
  ShieldCheck,
  WifiOff,
  X,
} from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react'
import type {
  ProjectPingInfo,
  ProjectStatus,
  ToastItem,
  UserRole,
} from '../types/lornet'

export function LornetLogoMark({ size = 28 }: { size?: number }) {
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center rounded-[10px] border border-white/20 bg-gradient-to-br from-white/20 via-indigo-300/10 to-sky-300/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_20px_-10px_rgba(129,140,248,0.6)]"
      style={{ width: size, height: size }}
    >
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M5 5.5V16.5C5 17.6046 5.89543 18.5 7 18.5H19"
          stroke="url(#lornetGrad)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="15.5" cy="9.5" r="3.2" fill="#e2e8f0" fillOpacity="0.92" />
        <circle
          cx="15.5"
          cy="9.5"
          r="5.5"
          stroke="#a5b4fc"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <defs>
          <linearGradient
            id="lornetGrad"
            x1="5"
            y1="5.5"
            x2="19"
            y2="18.5"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#f8fafc" />
            <stop offset="1" stopColor="#7dd3fc" />
          </linearGradient>
        </defs>
      </svg>
    </span>
  )
}

interface GlassCardProps {
  children: ReactNode
  className?: string
  tilt?: boolean
  onClick?: () => void
}

/**
 * Frosted glass card with optional subtle magnetic tilt and pointer highlight.
 */
export function GlassCard({
  children,
  className = '',
  tilt = false,
  onClick,
}: GlassCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [spot, setSpot] = useState({ x: 50, y: 0, active: false })

  const handleMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const el = cardRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const rx = (e.clientX - rect.left) / rect.width
    const ry = (e.clientY - rect.top) / rect.height

    setSpot({ x: rx * 100, y: ry * 100, active: true })

    if (tilt) {
      const rotateY = (rx - 0.5) * 4.6
      const rotateX = (0.5 - ry) * 4.2
      el.style.transform = `perspective(950px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-3px)`
    }
  }

  const handleLeave = () => {
    setSpot((prev) => ({ ...prev, active: false }))
    if (cardRef.current && tilt) {
      cardRef.current.style.transform =
        'perspective(950px) rotateX(0deg) rotateY(0deg) translateY(0px)'
    }
  }

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      onClick={onClick}
      className={`glass-card rounded-2xl will-change-transform ${className}`}
      style={{
        transition:
          'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), border-color 280ms ease, box-shadow 320ms ease',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(280px circle at ${spot.x}% ${spot.y}%, rgba(255, 255, 255, 0.085), transparent 65%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  )
}

export function AnimatedNumber({
  value,
  decimals = 0,
  suffix = '',
  prefix = '',
  duration = 750,
}: {
  value: number
  decimals?: number
  suffix?: string
  prefix?: string
  duration?: number
}) {
  const [display, setDisplay] = useState(0)
  const prevRef = useRef(0)

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    if (prefersReduced) {
      const raf = window.requestAnimationFrame(() => {
        setDisplay(value)
        prevRef.current = value
      })
      return () => window.cancelAnimationFrame(raf)
    }

    const startValue = prevRef.current
    const startTime = performance.now()
    let raf = 0

    const tick = (now: number) => {
      const elapsed = now - startTime
      const t = Math.min(1, elapsed / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(startValue + (value - startValue) * eased)
      if (t < 1) {
        raf = window.requestAnimationFrame(tick)
      } else {
        prevRef.current = value
      }
    }

    raf = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(raf)
  }, [value, duration])

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString('en-US')

  return (
    <span className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}

export function StatusBadge({ status }: { status: ProjectStatus }) {
  const styles: Record<
    ProjectStatus,
    { dot: string; text: string; bg: string; pulse?: boolean }
  > = {
    Up: {
      dot: 'bg-emerald-400',
      text: 'text-emerald-200 border-emerald-400/25',
      bg: 'bg-emerald-400/10',
      pulse: true,
    },
    Live: {
      dot: 'bg-emerald-400',
      text: 'text-emerald-200 border-emerald-400/25',
      bg: 'bg-emerald-400/10',
      pulse: true,
    },
    Beta: {
      dot: 'bg-sky-400',
      text: 'text-sky-200 border-sky-400/25',
      bg: 'bg-sky-400/10',
      pulse: true,
    },
    Maintenance: {
      dot: 'bg-amber-300',
      text: 'text-amber-200 border-amber-300/25',
      bg: 'bg-amber-300/10',
    },
    Down: {
      dot: 'bg-rose-400',
      text: 'text-rose-200 border-rose-400/30',
      bg: 'bg-rose-500/12',
    },
    Archived: {
      dot: 'bg-slate-400',
      text: 'text-slate-300 border-white/12',
      bg: 'bg-white/5',
    },
  }

  const s = styles[status]

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide ${s.bg} ${s.text}`}
    >
      <span className="relative flex h-1.5 w-1.5">
        {s.pulse && (
          <span
            className={`status-pulse-ring absolute inline-flex h-full w-full rounded-full ${s.dot}`}
          />
        )}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${s.dot}`} />
      </span>
      {status}
    </span>
  )
}

export function PingBadge({ ping }: { ping: ProjectPingInfo | undefined }) {
  if (!ping || ping.state === 'idle' || ping.state === 'checking') {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
        <Loader2 className="h-3 w-3 animate-spin text-slate-400" />
        Checking…
      </span>
    )
  }

  if (ping.state === 'up') {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-emerald-300">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        Website is up
        {ping.responseTimeMs !== null && (
          <span className="text-emerald-200/70 tabular-nums">
            · {ping.responseTimeMs}ms
          </span>
        )}
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-rose-300">
      <WifiOff className="h-3 w-3 text-rose-400" />
      {ping.label}
    </span>
  )
}

export function RoleBadge({ role }: { role: UserRole }) {
  if (role === 'owner') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-300/35 bg-indigo-400/15 px-2.5 py-0.5 text-[11px] font-medium text-indigo-100">
        <ShieldCheck className="h-3 w-3 text-indigo-200" />
        Owner
      </span>
    )
  }
  if (role === 'admin') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-sky-300/30 bg-sky-400/12 px-2.5 py-0.5 text-[11px] font-medium text-sky-100">
        <Shield className="h-3 w-3 text-sky-300" />
        Admin
      </span>
    )
  }
  if (role === 'member') {
    return (
      <span className="inline-flex items-center rounded-full border border-emerald-300/25 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-100">
        Member
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded-full border border-white/12 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
      Guest
    </span>
  )
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[]
  onDismiss: (id: string) => void
}) {
  const icons = {
    success: <CheckCircle2 className="h-4 w-4 text-emerald-300" />,
    warning: <AlertTriangle className="h-4 w-4 text-amber-300" />,
    danger: <AlertTriangle className="h-4 w-4 text-rose-300" />,
    neutral: <Info className="h-4 w-4 text-indigo-200" />,
  }

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-[90] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-6"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="glass-modal pointer-events-auto flex items-start gap-3 rounded-xl px-3.5 py-3"
          >
            <span className="mt-0.5 shrink-0">{icons[toast.tone]}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-slate-100">
                {toast.title}
              </p>
              {toast.description && (
                <p className="mt-0.5 truncate text-xs text-slate-400">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="cursor-pointer rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-slate-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'danger',
  onCancel,
  onConfirm,
}: {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  tone?: 'danger' | 'warning'
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#04060b]/70 p-4 backdrop-blur-md"
          onClick={onCancel}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-modal w-full max-w-md rounded-2xl p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
          >
            <div className="flex items-start gap-3.5">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                  tone === 'danger'
                    ? 'border-rose-400/25 bg-rose-500/12 text-rose-300'
                    : 'border-amber-300/25 bg-amber-400/12 text-amber-200'
                }`}
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3
                  id="confirm-modal-title"
                  className="text-base font-semibold text-white"
                >
                  {title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  {description}
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                className="glass-btn-secondary cursor-pointer rounded-xl px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={`cursor-pointer rounded-xl border px-4 py-2 text-sm font-semibold transition active:scale-[0.97] ${
                  tone === 'danger'
                    ? 'border-rose-300/40 bg-rose-500/85 text-white hover:bg-rose-500'
                    : 'border-amber-200/45 bg-amber-400/90 text-slate-950 hover:bg-amber-300'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
