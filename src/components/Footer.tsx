import { ShieldCheck } from 'lucide-react'
import { useLornet } from '../context/LornetContext'
import { LornetLogoMark } from './GlassPrimitives'

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  const { setView, openAuthModal, session, projects } = useLornet()

  return (
    <footer className="mt-16 px-4 pb-8 sm:px-6 sm:pb-10">
      <div className="glass-panel mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-2xl px-6 py-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <LornetLogoMark size={28} />
          <div>
            <p className="font-display text-sm font-semibold text-white">
              Lornet
            </p>
            <p className="font-mono text-[11px] text-slate-400">
              Central index · {projects.length} registered web projects
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-400">
          <a href="#projects" className="transition hover:text-slate-100">
            Directory
          </a>
          <button
            type="button"
            onClick={() => setView('admin')}
            className="inline-flex cursor-pointer items-center gap-1.5 transition hover:text-indigo-200"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Portal
          </button>
          {!session.isAuthenticated && (
            <button
              type="button"
              onClick={() => openAuthModal('signup')}
              className="cursor-pointer transition hover:text-slate-100"
            >
              Create Account
            </button>
          )}
          <span className="font-mono text-[11px] text-slate-500">
            © {CURRENT_YEAR} Lornet
          </span>
        </div>
      </div>
    </footer>
  )
}
