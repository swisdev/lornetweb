import type { AccentTheme, ProjectCategory, ProjectStatus } from '../types/lornet'

/**
 * Primary Owner account.
 * Exclusive authority to grant/revoke Admin access and cannot be modified or removed.
 */
export const OWNER_EMAIL = 'lolfaw99@gmail.com'

export const STORAGE_KEYS = {
  projects: 'lornet.v2.projects',
  admins: 'lornet.v2.admins',
  session: 'lornet.v2.session',
  credentials: 'lornet.v2.credentials',
  bookmarks: 'lornet.v2.bookmarks',
  activity: 'lornet.v2.activity',
  pings: 'lornet.v2.pings',
  guestId: 'lornet.v2.guest_id',
  bannerDismissed: 'lornet.v2.banner_dismissed',
} as const

export const PROJECT_CATEGORIES: readonly ProjectCategory[] = [
  'Web Apps',
  'Developer Tools',
  'Design Systems',
  'AI & Data',
  'Experiments',
] as const

export const PROJECT_STATUSES: readonly ProjectStatus[] = [
  'Up',
  'Live',
  'Beta',
  'Maintenance',
  'Down',
  'Archived',
] as const

export const ACCENT_THEMES: readonly {
  id: AccentTheme
  label: string
  swatch: string
  glow: string
  badgeBg: string
}[] = [
  {
    id: 'indigo',
    label: 'Indigo',
    swatch: '#818cf8',
    glow: 'from-indigo-500/25 via-indigo-400/10 to-transparent',
    badgeBg: 'rgba(129, 140, 248, 0.14)',
  },
  {
    id: 'cyan',
    label: 'Cyan',
    swatch: '#38bdf8',
    glow: 'from-sky-400/25 via-cyan-500/10 to-transparent',
    badgeBg: 'rgba(56, 189, 248, 0.14)',
  },
  {
    id: 'pearl',
    label: 'Pearl',
    swatch: '#e2e8f0',
    glow: 'from-slate-200/20 via-indigo-200/8 to-transparent',
    badgeBg: 'rgba(226, 232, 240, 0.13)',
  },
  {
    id: 'emerald',
    label: 'Mint',
    swatch: '#34d399',
    glow: 'from-emerald-400/22 via-teal-500/8 to-transparent',
    badgeBg: 'rgba(52, 211, 153, 0.14)',
  },
  {
    id: 'amber',
    label: 'Sand',
    swatch: '#fbbf24',
    glow: 'from-amber-300/22 via-orange-400/8 to-transparent',
    badgeBg: 'rgba(251, 191, 36, 0.14)',
  },
  {
    id: 'slate',
    label: 'Slate',
    swatch: '#94a3b8',
    glow: 'from-slate-400/22 via-slate-500/10 to-transparent',
    badgeBg: 'rgba(148, 163, 184, 0.14)',
  },
] as const

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function isOwnerEmail(email: string | null | undefined): boolean {
  if (!email) return false
  return normalizeEmail(email) === OWNER_EMAIL
}
