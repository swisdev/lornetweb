import { AnimatePresence, motion } from 'framer-motion'
import { Bookmark, Clock3, Sparkles, X } from 'lucide-react'
import { useLornet } from '../context/LornetContext'

/**
 * Tasteful, non-intrusive glass prompt encouraging visitors to create a free account
 * for synced bookmarks and personal activity tracking.
 */
export function AccountBanner() {
  const { session, bannerDismissed, dismissBanner, openAuthModal } = useLornet()

  const visible = !session.isAuthenticated && !bannerDismissed

  return (
    <AnimatePresence>
      {visible && (
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8, height: 0 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="px-4 pt-4 pb-2 sm:px-6"
        >
          <div className="glass-card glass-sheen mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 rounded-2xl border-indigo-200/15 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-300/25 bg-indigo-400/12 text-indigo-200">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-display text-[15px] font-semibold text-white">
                  Make Lornet yours with a free account
                </h3>
                <p className="mt-0.5 text-[13px] text-slate-300">
                  Save favorite deployments, keep a personal launch history, and pick up right where you left off across visits.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Bookmark className="h-3 w-3 text-indigo-200" />
                    Pinned bookmarks
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock3 className="h-3 w-3 text-sky-200" />
                    Activity history
                  </span>
                </div>
              </div>
            </div>

            <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
              <button
                type="button"
                onClick={() => openAuthModal('signup')}
                className="glass-btn-primary flex-1 cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold sm:flex-none"
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={dismissBanner}
                aria-label="Dismiss account recommendation"
                className="glass-btn-secondary inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
