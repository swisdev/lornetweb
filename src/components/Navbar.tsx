import { AnimatePresence, motion } from 'framer-motion'
import {
  ChevronDown,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  UserCircle2,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLornet } from '../context/LornetContext'
import { calculateOverallUptime } from '../services/lornetService'
import { LornetLogoMark, RoleBadge } from './GlassPrimitives'

export function Navbar() {
  const {
    view,
    setView,
    session,
    canAccessAdmin,
    openAuthModal,
    signOut,
    bookmarks,
    projects,
    pingMap,
  } = useLornet()

  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [hiddenOnScroll, setHiddenOnScroll] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const lastScrollYRef = useRef(0)

  const summary = calculateOverallUptime(projects, pingMap)

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  // Smooth auto-hide on scroll down, reveal on scroll up
  useEffect(() => {
    lastScrollYRef.current = window.scrollY
    let ticking = false

    const handleScroll = () => {
      if (ticking) return
      ticking = true
      window.requestAnimationFrame(() => {
        const currentY = window.scrollY
        const delta = currentY - lastScrollYRef.current

        if (currentY < 60) {
          setHiddenOnScroll(false)
        } else if (delta > 8 && currentY > 96) {
          setHiddenOnScroll(true)
        } else if (delta < -6) {
          setHiddenOnScroll(false)
        }

        lastScrollYRef.current = currentY
        ticking = false
      })
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const isHidden = hiddenOnScroll && !menuOpen && !mobileOpen

  const indicatorColor =
    summary.downCount > 0
      ? 'bg-rose-400'
      : summary.checkedCount === 0
        ? 'bg-sky-300'
        : 'bg-emerald-400'

  const indicatorLabel =
    summary.monitoredCount === 0
      ? '0 Websites'
      : summary.checkedCount === 0
        ? `Checking ${summary.monitoredCount}…`
        : `${summary.upCount}/${summary.monitoredCount} Up`

  return (
    <motion.header
      initial={false}
      animate={{
        y: isHidden ? -104 : 0,
        opacity: isHidden ? 0 : 1,
      }}
      transition={{
        duration: 0.32,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`sticky top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4 ${
        isHidden ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
    >
      <div className="glass-nav mx-auto flex h-14 max-w-7xl items-center justify-between rounded-2xl px-3.5 sm:h-[60px] sm:px-5">
        {/* Left: Brand */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setView('hub')}
            className="group flex cursor-pointer items-center gap-2.5 text-left focus:outline-none"
          >
            <LornetLogoMark size={30} />
            <div className="flex flex-col">
              <span className="font-display text-[15px] font-bold tracking-tight text-white transition group-hover:text-indigo-100">
                Lornet
              </span>
              <span className="hidden font-mono text-[10px] tracking-[0.06em] text-slate-400 sm:block">
                PROJECT HUB
              </span>
            </div>
          </button>

          <div className="hidden h-5 w-px bg-white/10 lg:block" />

          <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 lg:flex">
            <span className="relative flex h-1.5 w-1.5">
              {summary.downCount === 0 && (
                <span
                  className={`status-pulse-ring absolute inline-flex h-full w-full rounded-full ${indicatorColor}`}
                />
              )}
              <span
                className={`relative inline-flex h-1.5 w-1.5 rounded-full ${indicatorColor}`}
              />
            </span>
            <span className="font-mono text-[11px] text-slate-300 tabular-nums">
              {indicatorLabel}
            </span>
          </div>
        </div>

        {/* Center: Navigation switcher */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-xl border border-white/8 bg-black/25 p-1 md:flex"
        >
          <button
            type="button"
            onClick={() => setView('hub')}
            className={`relative cursor-pointer rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition ${
              view === 'hub' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {view === 'hub' && (
              <motion.span
                layoutId="nav-active-pill"
                transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                className="absolute inset-0 rounded-lg border border-white/14 bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              <LayoutGrid className="h-3.5 w-3.5" />
              Project Hub
            </span>
          </button>

          {view === 'hub' && (
            <a
              href="#projects"
              className="rounded-lg px-3.5 py-1.5 text-[13px] font-medium text-slate-400 transition hover:text-slate-200"
            >
              Directory
            </a>
          )}

          <button
            type="button"
            onClick={() => setView('admin')}
            className={`relative cursor-pointer rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition ${
              view === 'admin'
                ? 'text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {view === 'admin' && (
              <motion.span
                layoutId="nav-active-pill"
                transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                className="absolute inset-0 rounded-lg border border-indigo-300/25 bg-indigo-400/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin Portal
            </span>
          </button>
        </nav>

        {/* Right: Account controls */}
        <div className="flex items-center gap-2">
          {session.isAuthenticated ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="glass-btn-secondary flex cursor-pointer items-center gap-2 rounded-xl py-1 pr-2.5 pl-1.5"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-gradient-to-br from-indigo-400/30 to-sky-400/20 font-mono text-[11px] font-semibold text-white">
                  {session.avatarInitials}
                </span>
                <span className="hidden max-w-[120px] truncate text-[13px] font-medium text-slate-100 sm:inline">
                  {session.displayName}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-slate-400 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
                />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    className="glass-modal absolute right-0 mt-2.5 w-64 rounded-2xl p-2"
                  >
                    <div className="border-b border-white/8 px-3 py-2.5">
                      <p className="truncate text-sm font-semibold text-white">
                        {session.displayName}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                        {session.email}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <RoleBadge role={session.role} />
                        <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                          {bookmarks.length} saved
                        </span>
                      </div>
                    </div>

                    <div className="mt-1 flex flex-col gap-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false)
                          setView('hub')
                        }}
                        className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] text-slate-200 transition hover:bg-white/8"
                      >
                        <LayoutGrid className="h-4 w-4 text-slate-400" />
                        Project Hub
                      </button>

                      {canAccessAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false)
                            setView('admin')
                          }}
                          className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] text-indigo-100 transition hover:bg-indigo-400/12"
                        >
                          <ShieldCheck className="h-4 w-4 text-indigo-300" />
                          Open Admin Portal
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false)
                          openAuthModal('signin')
                        }}
                        className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] text-slate-200 transition hover:bg-white/8"
                      >
                        <UserCircle2 className="h-4 w-4 text-slate-400" />
                        Switch Account
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false)
                          signOut()
                        }}
                        className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] text-rose-200 transition hover:bg-rose-500/12"
                      >
                        <LogOut className="h-4 w-4 text-rose-300" />
                        Sign Out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openAuthModal('signin')}
                className="glass-btn-secondary hidden cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[13px] font-medium sm:inline-flex"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </button>
              <button
                type="button"
                onClick={() => openAuthModal('signup')}
                className="glass-btn-primary cursor-pointer rounded-xl px-3.5 py-1.5 text-[13px] font-semibold"
              >
                Get Started
              </button>
            </div>
          )}

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="glass-btn-secondary inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="glass-modal mx-auto mt-2 max-w-7xl rounded-2xl p-2 md:hidden"
          >
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false)
                  setView('hub')
                }}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                  view === 'hub'
                    ? 'bg-white/10 text-white'
                    : 'text-slate-300 hover:bg-white/6'
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
                Project Hub
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false)
                  setView('admin')
                }}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                  view === 'admin'
                    ? 'bg-indigo-400/15 text-indigo-100'
                    : 'text-slate-300 hover:bg-white/6'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Portal
              </button>
              {!session.isAuthenticated && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    openAuthModal('signin')
                  }}
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/6"
                >
                  <LogIn className="h-4 w-4" />
                  Sign In
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  )
}
