import { AnimatePresence, motion } from 'framer-motion'
import { Bookmark, Search, SlidersHorizontal, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useLornet } from '../context/LornetContext'
import { PROJECT_CATEGORIES } from '../lib/constants'
import type { Project, ProjectCategory } from '../types/lornet'
import { ProjectCard } from './ProjectCard'
import { ProjectPreviewModal } from './ProjectPreviewModal'

type SortOption = 'featured' | 'visits' | 'recent' | 'name'

export function ProjectHub() {
  const { projects, bookmarks, toggleBookmark, recordActivity } = useLornet()

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'All' | ProjectCategory>('All')
  const [savedOnly, setSavedOnly] = useState(false)
  const [sortBy, setSortBy] = useState<SortOption>('featured')
  const [selected, setSelected] = useState<Project | null>(null)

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
        project.tags.some((tag) => tag.toLowerCase().includes(q)) ||
        project.url.toLowerCase().includes(q)
      )
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'visits') return b.monthlyVisits - a.monthlyVisits
      if (sortBy === 'recent') {
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      }
      if (sortBy === 'name') return a.title.localeCompare(b.title)
      // featured
      if (Boolean(b.featured) !== Boolean(a.featured)) {
        return b.featured ? 1 : -1
      }
      return b.monthlyVisits - a.monthlyVisits
    })
  }, [projects, bookmarks, query, category, savedOnly, sortBy])

  const handleCategoryChange = (next: 'All' | ProjectCategory) => {
    setCategory(next)
    recordActivity(
      'Filter',
      'Project Hub',
      `Filtered directory by category: ${next}`,
    )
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
              Hosted Projects
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Browse live deployments, filter by category, or bookmark favorites for fast access.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="glass-pill rounded-full px-3 py-1 font-mono text-xs text-slate-300 tabular-nums">
              {filtered.length} of {projects.length} shown
            </span>
          </div>
        </div>

        {/* Search & Filter control surface */}
        <div className="glass-panel mt-6 rounded-2xl p-3.5 sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            {/* Search input */}
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onBlur={handleSearchBlur}
                placeholder="Search projects, tags, or URLs..."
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

            {/* Secondary controls */}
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
                    Most visited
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

          {/* Category pills */}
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
                  index={index}
                  isBookmarked={bookmarks.includes(project.id)}
                  onToggleBookmark={() => toggleBookmark(project.id)}
                  onInspect={() => {
                    setSelected(project)
                    recordActivity(
                      'Page View',
                      project.title,
                      'Opened project preview modal',
                    )
                  }}
                  onLaunch={() => {
                    recordActivity(
                      'Project Launch',
                      project.title,
                      `Launched ${project.url} from directory card`,
                    )
                  }}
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
              No matching projects
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-400">
              Try adjusting your search query or switching back to all categories.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="glass-btn-secondary mt-5 cursor-pointer rounded-xl px-4 py-2 text-xs font-medium"
            >
              Reset filters
            </button>
          </motion.div>
        )}
      </div>

      <ProjectPreviewModal
        project={selected}
        onClose={() => setSelected(null)}
        isBookmarked={selected ? bookmarks.includes(selected.id) : false}
        onToggleBookmark={() => {
          if (selected) toggleBookmark(selected.id)
        }}
        onLaunch={() => {
          if (selected) {
            recordActivity(
              'Project Launch',
              selected.title,
              `Launched ${selected.url} from preview modal`,
            )
          }
        }}
      />
    </section>
  )
}
