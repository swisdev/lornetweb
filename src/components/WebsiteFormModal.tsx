import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import {
  ACCENT_THEMES,
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
} from '../lib/constants'
import type {
  AccentTheme,
  Project,
  ProjectCategory,
  ProjectDraft,
  ProjectStatus,
} from '../types/lornet'

const EMPTY_DRAFT: ProjectDraft = {
  title: '',
  url: '',
  description: '',
  category: 'Web Apps',
  status: 'Up',
  tags: [],
  accent: 'indigo',
  featured: false,
  version: 'v1.0',
}

interface WebsiteFormModalProps {
  open: boolean
  editing: Project | null
  onClose: () => void
  onSubmit: (draft: ProjectDraft) => { ok: boolean; error?: string }
}

export function WebsiteFormModal({
  open,
  editing,
  onClose,
  onSubmit,
}: WebsiteFormModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <WebsiteFormDialog
          key={editing?.id ?? 'new'}
          editing={editing}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      )}
    </AnimatePresence>
  )
}

function WebsiteFormDialog({
  editing,
  onClose,
  onSubmit,
}: {
  editing: Project | null
  onClose: () => void
  onSubmit: (draft: ProjectDraft) => { ok: boolean; error?: string }
}) {
  const [draft, setDraft] = useState<ProjectDraft>(() =>
    editing
      ? {
          title: editing.title,
          url: editing.url,
          description: editing.description,
          category: editing.category,
          status: editing.status,
          tags: editing.tags,
          accent: editing.accent,
          featured: Boolean(editing.featured),
          version: editing.version,
        }
      : EMPTY_DRAFT,
  )
  const [tagsText, setTagsText] = useState<string>(() =>
    editing ? editing.tags.join(', ') : '',
  )
  const [formError, setFormError] = useState('')

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const parsedTags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 6)

    const res = onSubmit({ ...draft, tags: parsedTags })
    if (!res.ok) {
      setFormError(res.error ?? 'Could not save website.')
      return
    }
    onClose()
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[82] flex items-center justify-center overflow-y-auto bg-[#04060b]/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="glass-modal my-auto w-full max-w-xl rounded-3xl p-6"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-bold text-white">
              {editing ? 'Edit Website' : 'Add New Website'}
            </h3>
            <p className="text-xs text-slate-400">
              {editing
                ? 'Updates apply immediately across the hub and re-ping if the URL changed.'
                : 'Lornet will automatically ping this URL after adding it.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close website form"
            className="cursor-pointer rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Website Title *
              </label>
              <input
                type="text"
                required
                autoFocus
                value={draft.title}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="e.g. My App"
                className="glass-input h-10 w-full rounded-xl px-3 text-sm text-white placeholder:text-slate-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Version
              </label>
              <input
                type="text"
                value={draft.version}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, version: e.target.value }))
                }
                placeholder="v1.0"
                className="glass-input h-10 w-full rounded-xl px-3 font-mono text-sm text-white placeholder:text-slate-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Website URL *
            </label>
            <input
              type="text"
              required
              value={draft.url}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, url: e.target.value }))
              }
              placeholder="https://example.com"
              className="glass-input h-10 w-full rounded-xl px-3 font-mono text-sm text-white placeholder:text-slate-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Description <span className="text-slate-500">(optional)</span>
            </label>
            <textarea
              rows={3}
              value={draft.description}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Short description of this website..."
              className="glass-input w-full resize-none rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-slate-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Category
              </label>
              <select
                value={draft.category}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    category: e.target.value as ProjectCategory,
                  }))
                }
                className="glass-input h-10 w-full rounded-xl px-3 text-sm text-white"
              >
                {PROJECT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="bg-[#0c111d]">
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Status
              </label>
              <select
                value={draft.status}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    status: e.target.value as ProjectStatus,
                  }))
                }
                className="glass-input h-10 w-full rounded-xl px-3 text-sm text-white"
              >
                {PROJECT_STATUSES.map((status) => (
                  <option key={status} value={status} className="bg-[#0c111d]">
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Tags <span className="text-slate-500">(comma separated, up to 6)</span>
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="Web, Production, Tool"
              className="glass-input h-10 w-full rounded-xl px-3 text-sm text-white placeholder:text-slate-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div>
              <span className="mb-1.5 block text-xs font-medium text-slate-300">
                Card Accent
              </span>
              <div className="flex items-center gap-2">
                {ACCENT_THEMES.map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    aria-label={theme.label}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        accent: theme.id as AccentTheme,
                      }))
                    }
                    className={`h-7 w-7 cursor-pointer rounded-full border-2 transition ${
                      draft.accent === theme.id
                        ? 'scale-110 border-white'
                        : 'border-white/20 opacity-75 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: theme.swatch }}
                  />
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-200">
              <input
                type="checkbox"
                checked={draft.featured}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, featured: e.target.checked }))
                }
                className="h-4 w-4 rounded border-white/20 accent-indigo-400"
              />
              Featured website
            </label>
          </div>

          {formError && (
            <p className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="glass-btn-secondary cursor-pointer rounded-xl px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="glass-btn-primary cursor-pointer rounded-xl px-5 py-2 text-sm font-semibold"
            >
              {editing ? 'Save Changes' : 'Add Website'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  )
}
