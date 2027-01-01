import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  ArrowUpRight,
  Bookmark,
  Calendar,
  Globe2,
  Pencil,
  RefreshCw,
  Shield,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect } from 'react'
import { ACCENT_THEMES, PROJECT_STATUSES } from '../lib/constants'
import { extractHostname, formatRelativeTime } from '../lib/format'
import { calculateProjectUptime } from '../services/lornetService'
import type { Project, ProjectPingInfo, ProjectStatus } from '../types/lornet'
import { PingBadge, StatusBadge } from './GlassPrimitives'

interface ProjectPreviewModalProps {
  project: Project | null
  ping: ProjectPingInfo | undefined
  canManage?: boolean
  onClose: () => void
  isBookmarked: boolean
  onToggleBookmark: () => void
  onPingNow: () => void
  onLaunch: () => void
  onStatusChange?: (status: ProjectStatus) => void
  onEdit?: () => void
  onDelete?: () => void
}

export function ProjectPreviewModal({
  project,
  ping,
  canManage = false,
  onClose,
  isBookmarked,
  onToggleBookmark,
  onPingNow,
  onLaunch,
  onStatusChange,
  onEdit,
  onDelete,
}: ProjectPreviewModalProps) {
  useEffect(() => {
    if (!project) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [project, onClose])

  const accent = project
    ? (ACCENT_THEMES.find((t) => t.id === project.accent) ?? ACCENT_THEMES[0])
    : ACCENT_THEMES[0]

  const uptimePct = calculateProjectUptime(ping)

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[75] flex items-center justify-center bg-[#04060b]/72 p-4 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-modal relative w-full max-w-2xl overflow-hidden rounded-3xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="preview-modal-title"
          >
            <div className="relative h-40 w-full overflow-hidden border-b border-white/10 bg-[#080c15]">
              <div
                className={`absolute inset-0 bg-gradient-to-br ${accent.glow}`}
              />
              <div
                className="absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    'radial-gradient(rgba(255,255,255,0.28) 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              />

              <button
                type="button"
                onClick={onClose}
                aria-label="Close preview"
                className="absolute top-4 right-4 cursor-pointer rounded-xl border border-white/15 bg-black/40 p-2 text-slate-200 backdrop-blur-md transition hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="absolute right-6 bottom-5 left-6 flex items-end justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge
                      status={
                        (project.status === 'Up' || project.status === 'Live') &&
                        ping?.state === 'down'
                          ? 'Down'
                          : project.status === 'Down' && ping?.state === 'up'
                            ? 'Up'
                            : project.status
                      }
                    />
                    <span className="rounded-full border border-white/12 bg-black/35 px-2.5 py-0.5 font-mono text-[11px] text-slate-200">
                      {project.category}
                    </span>
                    <span className="rounded-full border border-white/10 bg-black/30 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                      {project.version}
                    </span>
                  </div>
                  <h3
                    id="preview-modal-title"
                    className="font-display mt-2.5 text-2xl font-bold tracking-tight text-white sm:text-3xl"
                  >
                    {project.title}
                  </h3>
                </div>
              </div>
            </div>

            <div className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono text-xs text-slate-400">
                  <Globe2 className="h-3.5 w-3.5 text-indigo-200" />
                  <span className="truncate">{extractHostname(project.url)}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <PingBadge ping={ping} />
                  {project.status !== 'Archived' && (
                    <button
                      type="button"
                      onClick={onPingNow}
                      disabled={ping?.state === 'checking'}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 font-mono text-[10px] text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-2.5 w-2.5 ${ping?.state === 'checking' ? 'animate-spin' : ''}`}
                      />
                      Ping
                    </button>
                  )}
                </div>
              </div>

              <p className="mt-3 text-[14.5px] leading-relaxed text-slate-200">
                {project.description ||
                  'No extended description provided for this website yet.'}
              </p>

              {/* Accurate live metrics */}
              <div className="mt-5 grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Activity className="h-3.5 w-3.5 text-sky-300" />
                    Launches
                  </div>
                  <p className="font-mono mt-1.5 text-lg font-semibold text-white tabular-nums">
                    {project.visits}
                  </p>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Shield className="h-3.5 w-3.5 text-emerald-300" />
                    Uptime
                  </div>
                  <p className="font-mono mt-1.5 text-lg font-semibold text-white tabular-nums">
                    {uptimePct !== null
                      ? `${uptimePct.toFixed(uptimePct % 1 === 0 ? 0 : 1)}%`
                      : '—'}
                  </p>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Calendar className="h-3.5 w-3.5 text-indigo-200" />
                    Last Checked
                  </div>
                  <p className="font-mono mt-1.5 text-sm font-semibold text-white">
                    {ping?.lastCheckedAt
                      ? formatRelativeTime(ping.lastCheckedAt)
                      : 'Pending'}
                  </p>
                </div>
              </div>

              {ping && ping.history.length > 0 && (
                <div className="mt-4">
                  <p className="mb-1.5 font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                    Recent Ping History ({ping.history.length} checks)
                  </p>
                  <div className="flex items-center gap-1">
                    {ping.history.map((check, i) => (
                      <span
                        key={`${check.at}-${i}`}
                        title={`${check.ok ? 'Up' : 'No response'}${check.ms !== null ? ` · ${check.ms}ms` : ''} · ${new Date(check.at).toLocaleTimeString()}`}
                        className={`h-5 flex-1 rounded-sm transition hover:opacity-80 ${
                          check.ok ? 'bg-emerald-400/75' : 'bg-rose-400/75'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {project.tags.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-slate-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-white/[0.08] pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onToggleBookmark}
                    className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition active:scale-[0.98] ${
                      isBookmarked
                        ? 'border-indigo-300/35 bg-indigo-400/18 text-indigo-100'
                        : 'border-white/12 bg-white/[0.04] text-slate-200 hover:bg-white/[0.09]'
                    }`}
                  >
                    <Bookmark
                      className="h-3.5 w-3.5"
                      fill={isBookmarked ? 'currentColor' : 'none'}
                    />
                    {isBookmarked ? 'Saved' : 'Save'}
                  </button>

                  {canManage && onStatusChange && (
                    <select
                      value={project.status}
                      aria-label={`Change status for ${project.title}`}
                      onChange={(e) =>
                        onStatusChange(e.target.value as ProjectStatus)
                      }
                      className="glass-input h-8.5 cursor-pointer rounded-xl px-2.5 text-xs font-medium text-slate-100"
                    >
                      {PROJECT_STATUSES.map((status) => (
                        <option
                          key={status}
                          value={status}
                          className="bg-[#0c111d]"
                        >
                          {status}
                        </option>
                      ))}
                    </select>
                  )}

                  {canManage && onEdit && (
                    <button
                      type="button"
                      onClick={onEdit}
                      className="glass-btn-secondary inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-medium"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                  )}

                  {canManage && onDelete && (
                    <button
                      type="button"
                      onClick={onDelete}
                      className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>

                <a
                  href={project.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onLaunch}
                  className="glass-btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
                >
                  Open Website
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
