import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Mail, ShieldCheck, User, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useLornet } from '../context/LornetContext'
import { SUPER_ADMIN_EMAIL } from '../lib/constants'
import { LornetLogoMark } from './GlassPrimitives'

export function AuthModal() {
  const { authModalOpen, authModalMode, closeAuthModal, signIn } = useLornet()

  useEffect(() => {
    if (!authModalOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [authModalOpen, closeAuthModal])

  return (
    <AnimatePresence>
      {authModalOpen && (
        <AuthModalDialog
          key={authModalMode}
          initialMode={authModalMode}
          onClose={closeAuthModal}
          onSignIn={signIn}
        />
      )}
    </AnimatePresence>
  )
}

function AuthModalDialog({
  initialMode,
  onClose,
  onSignIn,
}: {
  initialMode: 'signin' | 'signup'
  onClose: () => void
  onSignIn: (email: string, displayName?: string) => { ok: boolean; error?: string }
}) {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode)
  const [email, setEmail] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const result = onSignIn(email, mode === 'signup' ? displayName : undefined)
    if (!result.ok) {
      setError(result.error ?? 'Could not sign in.')
      return
    }
    setEmail('')
    setDisplayName('')
    setError('')
  }

  const quickFill = (targetEmail: string, label?: string) => {
    setEmail(targetEmail)
    if (label) setDisplayName(label)
    setError('')
  }

  return (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[85] flex items-center justify-center bg-[#04060b]/75 p-4 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-modal w-full max-w-md rounded-3xl p-6 sm:p-7"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <LornetLogoMark size={32} />
                <div>
                  <h3
                    id="auth-modal-title"
                    className="font-display text-lg font-bold text-white"
                  >
                    {mode === 'signin' ? 'Sign in to Lornet' : 'Create your account'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {mode === 'signin'
                      ? 'Sync bookmarks or access your authorized workspace.'
                      : 'Unlock bookmarks and personal activity history.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close sign in dialog"
                className="cursor-pointer rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Mode switcher */}
            <div className="mt-5 grid grid-cols-2 rounded-xl border border-white/8 bg-black/25 p-1">
              {(['signin', 'signup'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setMode(tab)
                    setError('')
                  }}
                  className={`relative cursor-pointer rounded-lg py-1.5 text-xs font-medium transition ${
                    mode === tab ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {mode === tab && (
                    <motion.span
                      layoutId="auth-mode-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-lg border border-white/12 bg-white/10"
                    />
                  )}
                  <span className="relative z-10">
                    {tab === 'signin' ? 'Sign In' : 'Create Account'}
                  </span>
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              {mode === 'signup' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Display Name <span className="text-slate-500">(optional)</span>
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Alex Mercer"
                      className="glass-input h-10 w-full rounded-xl pr-3.5 pl-10 text-sm text-white placeholder:text-slate-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (error) setError('')
                    }}
                    placeholder="you@example.com"
                    className="glass-input h-10 w-full rounded-xl pr-3.5 pl-10 text-sm text-white placeholder:text-slate-500"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="glass-btn-primary inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-semibold"
              >
                {mode === 'signin' ? 'Continue' : 'Create Account'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Demo RBAC quick switcher */}
            <div className="mt-5 border-t border-white/[0.08] pt-4">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5 text-indigo-200" />
                Local session preview — test role permissions
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => quickFill(SUPER_ADMIN_EMAIL, 'Lornet Owner')}
                  className="cursor-pointer rounded-lg border border-indigo-300/25 bg-indigo-400/10 px-2.5 py-1 font-mono text-[11px] text-indigo-100 transition hover:bg-indigo-400/20"
                >
                  Super Admin
                </button>
                <button
                  type="button"
                  onClick={() => quickFill('elena.k@lornet.app', 'Elena K.')}
                  className="cursor-pointer rounded-lg border border-sky-300/25 bg-sky-400/10 px-2.5 py-1 font-mono text-[11px] text-sky-100 transition hover:bg-sky-400/20"
                >
                  Admin
                </button>
                <button
                  type="button"
                  onClick={() => quickFill('maya.patel@studio.co', 'Maya Patel')}
                  className="cursor-pointer rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-1 font-mono text-[11px] text-slate-200 transition hover:bg-white/10"
                >
                  Member
                </button>
              </div>
              <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500">
                Auth runs locally in this demo build and is isolated inside{' '}
                <span className="font-mono text-slate-400">lornetService.ts</span>{' '}
                for straightforward backend OAuth/JWT wiring.
              </p>
            </div>
          </motion.div>
        </motion.div>
  )
}
