import {
  ArrowUpRight,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useLornet } from '../../context/LornetContext'
import { ACCENT_THEMES, PROJECT_STATUSES } from '../../lib/constants'
import { extractHostname, formatRelativeTime } from '../../lib/format'
import type { Project, ProjectStatus } from '../../types/lornet'
import { ConfirmModal, PingBadge } from '../GlassPrimitives'
import { WebsiteFormModal } from '../WebsiteFormModal'

export function ProjectsManager() {
  const {
    projects,
    pingMap,
    isPingingAll,
    pingProject,
    pingAllProjects,
    createProject,
    updateProject,
    setProjectStatus,
    deleteProject,
  } = useLornet()

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | ProjectStatus>('All')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Project | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return projects.filter((p) => {
      if (statusFilter !== 'All' && p.status !== statusFilter) return false
      if (!q) return true
      return (
        p.title.toLowerCase().includes(q) ||
        p.url.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      )
    })
  }, [projects, query, statusFilter])

  const openCreate = () => {
    setEditing(null)
    setModalOpen(true)
  }

  const openEdit = (project: Project) => {
    setEditing(project)
    setModalOpen(true)
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
            Websites Manager
          </h2>
          <p className="mt-0.5 text-sm text-slate-400">
            Add websites, edit details, toggle statuses inline, remove entries, and run live pings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void pingAllProjects(true)}
            disabled={isPingingAll || projects.length === 0}
            className="glass-btn-secondary inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isPingingAll ? 'animate-spin' : ''}`}
            />
            {isPingingAll ? 'Pinging…' : 'Ping All'}
          </button>

          <button
            type="button"
            onClick={openCreate}
            className="glass-btn-primary inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            Add Website
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-panel flex flex-col gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by name, URL, category, or tag..."
            className="glass-input h-10 w-full rounded-xl pr-3.5 pl-10 text-sm text-white placeholder:text-slate-500"
          />
        </div>
        <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-white/10 bg-black/25 p-1">
          {(['All', ...PROJECT_STATUSES] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`shrink-0 cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                statusFilter === status
                  ? 'bg-white/12 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Responsive Table */}
      <div className="glass-panel overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-white/[0.08] bg-white/[0.02] font-mono text-[11px] font-medium tracking-wider text-slate-400 uppercase">
                <th className="px-5 py-3.5">Website</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Live Ping</th>
                <th className="px-4 py-3.5">Launches</th>
                <th className="px-4 py-3.5">Updated</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {filtered.map((project) => {
                const ping = pingMap[project.id]
                return (
                  <tr
                    key={project.id}
                    className="transition hover:bg-white/[0.03]"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              ACCENT_THEMES.find((t) => t.id === project.accent)
                                ?.swatch ?? '#818cf8',
                          }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-medium text-white">
                              {project.title}
                            </span>
                            {project.featured && (
                              <Star
                                className="h-3.5 w-3.5 shrink-0 text-amber-300"
                                fill="currentColor"
                              />
                            )}
                          </div>
                          <a
                            href={project.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400 transition hover:text-indigo-200"
                          >
                            {extractHostname(project.url)}
                            <ArrowUpRight className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <select
                        value={project.status}
                        aria-label={`Change status for ${project.title}`}
                        onChange={(e) =>
                          setProjectStatus(
                            project.id,
                            e.target.value as ProjectStatus,
                          )
                        }
                        className="glass-input h-8 cursor-pointer rounded-lg px-2.5 text-xs font-medium text-slate-100"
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
                    </td>

                    <td className="px-4 py-3.5">
                      {project.status === 'Archived' ? (
                        <span className="font-mono text-[10px] text-slate-500">
                          Paused
                        </span>
                      ) : (
                        <PingBadge ping={ping} />
                      )}
                    </td>

                    <td className="px-4 py-3.5 font-mono text-xs text-slate-200 tabular-nums">
                      {project.visits}
                    </td>

                    <td className="px-4 py-3.5 font-mono text-xs text-slate-400">
                      {formatRelativeTime(project.updatedAt)}
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        {project.status !== 'Archived' && (
                          <button
                            type="button"
                            onClick={() => void pingProject(project.id)}
                            disabled={ping?.state === 'checking'}
                            aria-label={`Ping ${project.title}`}
                            title="Ping website now"
                            className="cursor-pointer rounded-lg border border-white/10 bg-white/[0.04] p-2 text-slate-300 transition hover:border-white/20 hover:bg-white/10 hover:text-white disabled:opacity-50"
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 ${ping?.state === 'checking' ? 'animate-spin' : ''}`}
                            />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(project)}
                          aria-label={`Edit ${project.title}`}
                          title="Edit website"
                          className="cursor-pointer rounded-lg border border-white/10 bg-white/[0.04] p-2 text-slate-300 transition hover:border-white/20 hover:bg-white/10 hover:text-white"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(project)}
                          aria-label={`Remove ${project.title}`}
                          title="Remove website"
                          className="cursor-pointer rounded-lg border border-rose-400/20 bg-rose-500/10 p-2 text-rose-300 transition hover:border-rose-400/40 hover:bg-rose-500/20 hover:text-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-sm text-slate-400"
                  >
                    No websites match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <WebsiteFormModal
        open={modalOpen}
        editing={editing}
        onClose={() => setModalOpen(false)}
        onSubmit={(draft) =>
          editing ? updateProject(editing.id, draft) : createProject(draft)
        }
      />

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title={`Remove "${pendingDelete?.title ?? ''}"?`}
        description="This removes the website from the public Lornet hub and clears its ping history."
        confirmLabel="Remove Website"
        tone="danger"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) deleteProject(pendingDelete.id)
          setPendingDelete(null)
        }}
      />
    </div>
  )
}
