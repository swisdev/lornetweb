import { motion } from 'framer-motion'
import { ArrowUpRight, Bookmark, Eye, Pencil, Trash2 } from 'lucide-react'
import { ACCENT_THEMES } from '../lib/constants'
import { extractHostname, formatCompactNumber } from '../lib/format'
import type { Project, ProjectPingInfo } from '../types/lornet'
import { GlassCard, PingBadge, StatusBadge } from './GlassPrimitives'

function ProjectPreviewArtwork({
  project,
  ping,
}: {
  project: Project
  ping: ProjectPingInfo | undefined
}) {
  const accent =
    ACCENT_THEMES.find((t) => t.id === project.accent) ?? ACCENT_THEMES[0]
  const hostname = extractHostname(project.url)

  return (
    <div className="relative h-32 w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#090d16]/80">
      <div
        className={`absolute inset-0 bg-gradient-to-br ${accent.glow} opacity-90 transition-opacity duration-500 group-hover:opacity-100`}
      />

      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.22) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      />

      <div className="relative z-10 flex h-full flex-col justify-between p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-white/20" />
            <span className="h-2 w-2 rounded-full bg-white/15" />
            <span className="h-2 w-2 rounded-full bg-white/10" />
          </div>
          <span className="max-w-[165px] truncate rounded-md border border-white/10 bg-black/35 px-2 py-0.5 font-mono text-[10px] text-slate-300">
            {hostname}
          </span>
        </div>

        <div className="flex items-end justify-between gap-3 transition-transform duration-500 ease-out group-hover:-translate-y-1">
          <div className="flex-1 space-y-1.5">
            <div className="h-2 w-16 rounded-full bg-white/28" />
            <div className="h-1.5 w-28 rounded-full bg-white/14" />
            <div className="mt-2 flex gap-1.5">
              <div
                className="h-6 w-10 rounded-md border border-white/10 bg-white/[0.06]"
                style={{
                  boxShadow: `inset 0 1px 0 ${accent.swatch}35`,
                }}
              />
              <div className="h-6 flex-1 rounded-md border border-white/8 bg-white/[0.04]" />
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 rounded-lg border border-white/10 bg-black/35 px-2.5 py-1.5 backdrop-blur-sm">
            <span className="font-mono text-[11px] font-semibold text-white tabular-nums">
              {ping?.state === 'up' && ping.responseTimeMs !== null
                ? `${ping.responseTimeMs}ms`
                : formatCompactNumber(project.visits)}
            </span>
            <span className="font-mono text-[9px] text-slate-400">
              {ping?.state === 'up' && ping.responseTimeMs !== null
                ? 'latency'
                : 'launches'}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

interface ProjectCardProps {
  project: Project
  ping: ProjectPingInfo | undefined
  index: number
  isBookmarked: boolean
  canManage?: boolean
  onToggleBookmark: () => void
  onInspect: () => void
  onLaunch: () => void
  onEdit?: () => void
  onDelete?: () => void
}

export function ProjectCard({
  project,
  ping,
  index,
  isBookmarked,
  canManage = false,
  onToggleBookmark,
  onInspect,
  onLaunch,
  onEdit,
  onDelete,
}: ProjectCardProps) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{
        duration: 0.44,
        delay: Math.min(index * 0.05, 0.3),
        ease: [0.22, 1, 0.36, 1],
      }}
      className="h-full"
    >
      <GlassCard tilt className="group flex h-full flex-col p-4">
        <div
          role="button"
          tabIndex={0}
          onClick={onInspect}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onInspect()
            }
          }}
          className="cursor-pointer focus:outline-none"
        >
          <ProjectPreviewArtwork project={project} ping={ping} />
        </div>

        {/* Status & category row */}
        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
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
            <span className="truncate font-mono text-[10px] tracking-wide text-slate-400 uppercase">
              {project.category}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {canManage && onEdit && (
              <button
                type="button"
                onClick={onEdit}
                aria-label={`Edit ${project.title}`}
                title="Edit website"
                className="cursor-pointer rounded-lg border border-white/8 bg-white/[0.03] p-1.5 text-slate-400 transition hover:border-white/20 hover:bg-white/10 hover:text-white active:scale-90"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
            {canManage && onDelete && (
              <button
                type="button"
                onClick={onDelete}
                aria-label={`Remove ${project.title}`}
                title="Remove website"
                className="cursor-pointer rounded-lg border border-rose-400/18 bg-rose-500/8 p-1.5 text-rose-300 transition hover:border-rose-400/40 hover:bg-rose-500/18 hover:text-rose-100 active:scale-90"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleBookmark}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark project'}
              className={`cursor-pointer rounded-lg border p-1.5 transition active:scale-90 ${
                isBookmarked
                  ? 'border-indigo-300/35 bg-indigo-400/18 text-indigo-100'
                  : 'border-white/8 bg-white/[0.03] text-slate-400 hover:border-white/18 hover:text-slate-100'
              }`}
            >
              <Bookmark
                className="h-3.5 w-3.5"
                fill={isBookmarked ? 'currentColor' : 'none'}
              />
            </button>
          </div>
        </div>

        {/* Live ping response line */}
        <div className="mt-2.5 flex items-center justify-between gap-2">
          {project.status === 'Archived' ? (
            <span className="font-mono text-[10px] text-slate-500">
              Monitoring paused
            </span>
          ) : (
            <PingBadge ping={ping} />
          )}
          <span className="shrink-0 font-mono text-[10px] text-slate-500 tabular-nums">
            {project.visits} {project.visits === 1 ? 'launch' : 'launches'}
          </span>
        </div>

        {/* Title & description */}
        <div className="mt-2.5 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display truncate text-[17px] font-semibold tracking-tight text-white">
              {project.title}
            </h3>
            <span className="shrink-0 font-mono text-[11px] text-slate-500">
              {project.version}
            </span>
          </div>

          {project.description ? (
            <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-relaxed text-slate-300/90">
              {project.description}
            </p>
          ) : (
            <p className="mt-1.5 text-[13px] italic text-slate-500">
              No description added yet.
            </p>
          )}

          {project.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {project.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-white/[0.07] bg-white/[0.035] px-2 py-0.5 text-[11px] font-medium text-slate-300"
                >
                  {tag}
                </span>
              ))}
              {project.tags.length > 3 && (
                <span className="rounded-md px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                  +{project.tags.length - 3}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="mt-4 flex items-center gap-2 border-t border-white/[0.07] pt-3.5">
          <button
            type="button"
            onClick={onInspect}
            className="glass-btn-secondary inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-200"
          >
            <Eye className="h-3.5 w-3.5" />
            Details
          </button>
          <a
            href={project.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onLaunch}
            className="glass-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
          >
            Open Live
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </GlassCard>
    </motion.div>
  )
}
