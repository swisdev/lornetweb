import { AnimatePresence, motion } from 'framer-motion'
import { Bookmark, Plus, RefreshCw, Search, SlidersHorizontal, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useLornet } from '../context/LornetContext'
import { PROJECT_CATEGORIES } from '../lib/constants'
import type { Project, ProjectCategory } from '../types/lornet'
import { ConfirmModal } from './GlassPrimitives'
import { ProjectCard } from './ProjectCard'
import { ProjectPreviewModal } from './ProjectPreviewModal'
import { WebsiteFormModal } from './WebsiteFormModal'

type SortOption = 'featured' | 'visits' | 'recent' | 'name'

export function ProjectHub() {
  const {
    projects,
    pingMap,
    isPingingAll,
    pingAllProjects,
    pingProject,
    bookmarks,
    toggleBookmark,
    recordActivity,
    recordProjectLaunch,
    canAccessAdmin,
    createProject,
    updateProject,
    setProjectStatus,
    deleteProject,
  } = useLornet()

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'All' | ProjectCategory>('All')
  const [savedOnly, setSavedOnly] = useState(false)
  const [sortBy, setSortBy] = useState<SortOption>('featured')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Project | null>(null)

  const selected: Project | null = useMemo(
    () => (selectedId ? projects.find((p) => p.id === selectedId) ?? null : null),
    [projects, selectedId],
  )

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: projects.length }
    for (const cat of PROJECT_CATEGORIES) {
      counts[cat] = projects.filter((p) => p.category === cat).length
    }
    return counts
  }, [projects])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = projects.filter((project) => {
      if (category !== 'All' && project.category !== category) return false
      if (savedOnly && !bookmarks.includes(project.id)) return false
      if (!q) return true
      return (
        project.title.toLowerCase().includes(q) ||
        project.description.toLowerCase().includes(q) ||
        project.category.toLowerCase().includes(q) ||
        project.status.toLowerCase().includes(q) ||
        project.tags.some((tag) => tag.toLowerCase().includes(q)) ||
        project.url.toLowerCase().includes(q)
      )
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'visits') return b.visits - a.visits
      if (sortBy === 'recent') {
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      }
      if (sortBy === 'name') return a.title.localeCompare(b.title)
      if (Boolean(b.featured) !== Boolean(a.featured)) {
        return b.featured ? 1 : -1
      }
      return b.visits - a.visits
    })
  }, [projects, bookmarks, query, category, savedOnly, sortBy])

  const handleCategoryChange = (next: 'All' | ProjectCategory) => {
    setCategory(next)
    recordActivity('Filter', 'Project Hub', `Filtered directory by ${next}`)
  }

  const handleSearchBlur = () => {
    const trimmed = query.trim()
    if (trimmed.length >= 2) {
      recordActivity(
        'Search',
        'Project Hub',
        `Searched "${trimmed}" (${filtered.length} matches)`,
      )
    }
  }

  const resetFilters = () => {
    setQuery('')
    setCategory('All')
    setSavedOnly(false)
    setSortBy('featured')
  }

  return (
    <section id="projects" className="scroll-mt-24 px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-7xl">
        {/* Section header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-indigo-200/90 uppercase">
              Directory
            </p>
            <h2 className="font-display mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Hosted Websites
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Live reachability is automatically checked every 60 seconds from your browser.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {canAccessAdmin && (
              <button
                type="button"
                onClick={() => {
                  setEditing(null)
                  setFormOpen(true)
                }}
                className="glass-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Website
              </button>
            )}
            <button
              type="button"
              onClick={() => void pingAllProjects(true)}
              disabled={isPingingAll || projects.length === 0}
              className="glass-btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3 w-3 ${isPingingAll ? 'animate-spin' : ''}`}
              />
              {isPingingAll ? 'Checking…' : 'Ping All'}
            </button>
            <span className="glass-pill rounded-full px-3 py-1.5 font-mono text-xs text-slate-300 tabular-nums">
              {filtered.length} of {projects.length} shown
            </span>
          </div>
        </div>

        {/* Search & Filter control surface */}
        <div className="glass-panel mt-6 rounded-2xl p-3.5 sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onBlur={handleSearchBlur}
                placeholder="Search websites, statuses, tags, or URLs..."
                className="glass-input h-10 w-full rounded-xl pr-9 pl-10 text-sm text-slate-100 placeholder:text-slate-500"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-md p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSavedOnly((prev) => !prev)}
                className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 text-xs font-medium transition active:scale-[0.97] ${
                  savedOnly
                    ? 'border-indigo-300/35 bg-indigo-400/18 text-indigo-100'
                    : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/20 hover:text-white'
                }`}
              >
                <Bookmark
                  className="h-3.5 w-3.5"
                  fill={savedOnly ? 'currentColor' : 'none'}
                />
                Saved
                <span className="font-mono text-[11px] opacity-80 tabular-nums">
                  {bookmarks.length}
                </span>
              </button>

              <div className="relative flex items-center">
                <SlidersHorizontal className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort projects"
                  className="glass-input h-10 cursor-pointer appearance-none rounded-xl pr-8 pl-8 text-xs font-medium text-slate-200"
                >
                  <option value="featured" className="bg-[#0c111d]">
                    Featured first
                  </option>
                  <option value="visits" className="bg-[#0c111d]">
                    Most launched
                  </option>
                  <option value="recent" className="bg-[#0c111d]">
                    Recently updated
                  </option>
                  <option value="name" className="bg-[#0c111d]">
                    Name (A–Z)
                  </option>
                </select>
              </div>
            </div>
          </div>

          <div className="mt-3.5 flex items-center gap-1.5 overflow-x-auto pb-1">
            {(['All', ...PROJECT_CATEGORIES] as const).map((cat) => {
              const active = category === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryChange(cat)}
                  className={`relative shrink-0 cursor-pointer rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="category-active-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      className="absolute inset-0 rounded-xl border border-white/16 bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    {cat}
                    <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                      {categoryCounts[cat] ?? 0}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Project Grid */}
        {filtered.length > 0 ? (
          <motion.div
            layout
            className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            <AnimatePresence mode="popLayout">
              {filtered.map((project, index) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  ping={pingMap[project.id]}
                  index={index}
                  isBookmarked={bookmarks.includes(project.id)}
                  canManage={canAccessAdmin}
                  onToggleBookmark={() => toggleBookmark(project.id)}
                  onInspect={() => {
                    setSelectedId(project.id)
                    recordActivity(
                      'Page View',
                      project.title,
                      'Opened project details modal',
                    )
                  }}
                  onLaunch={() => recordProjectLaunch(project, 'directory card')}
                  onEdit={() => {
                    setEditing(project)
                    setFormOpen(true)
                  }}
                  onDelete={() => setPendingDelete(project)}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel mt-6 flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-slate-400">
              <Search className="h-5 w-5" />
            </div>
            <h3 className="font-display mt-4 text-base font-semibold text-white">
              {projects.length === 0 ? 'No websites yet' : 'No matching websites'}
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-400">
              {projects.length === 0
                ? 'Sign in to the Admin Portal to add your first website.'
                : 'Try adjusting your search query or switching back to all categories.'}
            </p>
            {projects.length > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="glass-btn-secondary mt-5 cursor-pointer rounded-xl px-4 py-2 text-xs font-medium"
              >
                Reset filters
              </button>
            )}
          </motion.div>
        )}
      </div>

      <ProjectPreviewModal
        project={selected}
        ping={selected ? pingMap[selected.id] : undefined}
        canManage={canAccessAdmin}
        onClose={() => setSelectedId(null)}
        isBookmarked={selected ? bookmarks.includes(selected.id) : false}
        onToggleBookmark={() => {
          if (selected) toggleBookmark(selected.id)
        }}
        onPingNow={() => {
          if (selected) void pingProject(selected.id)
        }}
        onLaunch={() => {
          if (selected) recordProjectLaunch(selected, 'details modal')
        }}
        onStatusChange={(status) => {
          if (selected) setProjectStatus(selected.id, status)
        }}
        onEdit={() => {
          if (!selected) return
          const target = selected
          setSelectedId(null)
          setEditing(target)
          setFormOpen(true)
        }}
        onDelete={() => {
          if (!selected) return
          const target = selected
          setSelectedId(null)
          setPendingDelete(target)
        }}
      />

      <WebsiteFormModal
        open={formOpen}
        editing={editing}
        onClose={() => setFormOpen(false)}
        onSubmit={(draft) =>
          editing ? updateProject(editing.id, draft) : createProject(draft)
        }
      />

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title={`Remove "${pendingDelete?.title ?? ''}"?`}
        description="This removes the website from the Lornet directory and clears its ping history."
        confirmLabel="Remove Website"
        tone="danger"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) deleteProject(pendingDelete.id)
          setPendingDelete(null)
        }}
      />
    </section>
  )
}
