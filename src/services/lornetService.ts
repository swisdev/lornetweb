import {
  INITIAL_ACTIVITY_LOG,
  INITIAL_ADMIN_GRANTS,
  INITIAL_PROJECTS,
} from '../data/seedData'
import {
  STORAGE_KEYS,
  SUPER_ADMIN_EMAIL,
  isSuperAdminEmail,
  normalizeEmail,
} from '../lib/constants'
import type {
  ActivityLogEntry,
  AdminGrant,
  Project,
  UserRole,
} from '../types/lornet'

/**
 * Clean client-side persistence layer designed to mirror future backend API endpoints.
 * Replace the localStorage reads/writes below with fetch/Supabase/Firebase calls when ready.
 */

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function getOrCreateGuestSessionId(): string {
  try {
    const existing = sessionStorage.getItem(STORAGE_KEYS.guestId)
    if (existing) return existing
    const generated = `gst_${Math.random().toString(16).slice(2, 8)}`
    sessionStorage.setItem(STORAGE_KEYS.guestId, generated)
    return generated
  } catch {
    return 'gst_local1'
  }
}

export function loadProjects(): Project[] {
  return safeRead<Project[]>(STORAGE_KEYS.projects, INITIAL_PROJECTS)
}

export function saveProjects(projects: Project[]): void {
  safeWrite(STORAGE_KEYS.projects, projects)
}

export function loadAdminGrants(): AdminGrant[] {
  const stored = safeRead<AdminGrant[]>(STORAGE_KEYS.admins, INITIAL_ADMIN_GRANTS)
  // Always guarantee the hardcoded Super Admin owner record exists and cannot be altered
  const others = stored.filter((entry) => !isSuperAdminEmail(entry.email))
  const ownerSeed =
    stored.find((entry) => isSuperAdminEmail(entry.email)) ??
    INITIAL_ADMIN_GRANTS[0]
  return [
    {
      ...ownerSeed,
      email: SUPER_ADMIN_EMAIL,
      role: 'super_admin',
    },
    ...others.map((entry) => ({
      ...entry,
      email: normalizeEmail(entry.email),
      role: 'admin' as const,
    })),
  ]
}

export function saveAdminGrants(admins: AdminGrant[]): void {
  safeWrite(STORAGE_KEYS.admins, admins)
}

export function loadActivityLog(): ActivityLogEntry[] {
  return safeRead<ActivityLogEntry[]>(STORAGE_KEYS.activity, INITIAL_ACTIVITY_LOG)
}

export function saveActivityLog(entries: ActivityLogEntry[]): void {
  safeWrite(STORAGE_KEYS.activity, entries.slice(0, 120))
}

export function loadBookmarks(scopeKey: string): string[] {
  const map = safeRead<Record<string, string[]>>(STORAGE_KEYS.bookmarks, {})
  return map[scopeKey] ?? []
}

export function saveBookmarks(scopeKey: string, ids: string[]): void {
  const map = safeRead<Record<string, string[]>>(STORAGE_KEYS.bookmarks, {})
  map[scopeKey] = ids
  safeWrite(STORAGE_KEYS.bookmarks, map)
}

export function loadStoredSessionEmail(): string | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.session)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { email?: string }
    return parsed.email ? normalizeEmail(parsed.email) : null
  } catch {
    return null
  }
}

export function saveStoredSessionEmail(email: string | null): void {
  try {
    if (!email) {
      localStorage.removeItem(STORAGE_KEYS.session)
      return
    }
    localStorage.setItem(
      STORAGE_KEYS.session,
      JSON.stringify({ email: normalizeEmail(email), at: new Date().toISOString() }),
    )
  } catch {
    // Ignore storage errors
  }
}

export function loadBannerDismissed(): boolean {
  try {
    return sessionStorage.getItem(STORAGE_KEYS.bannerDismissed) === 'true'
  } catch {
    return false
  }
}

export function saveBannerDismissed(): void {
  try {
    sessionStorage.setItem(STORAGE_KEYS.bannerDismissed, 'true')
  } catch {
    // Ignore storage errors
  }
}

export function resolveUserRole(
  email: string | null | undefined,
  adminGrants: AdminGrant[],
): UserRole {
  if (!email) return 'guest'
  const normalized = normalizeEmail(email)
  if (isSuperAdminEmail(normalized)) return 'super_admin'
  if (adminGrants.some((entry) => normalizeEmail(entry.email) === normalized)) {
    return 'admin'
  }
  return 'member'
}

export function detectDeviceType(): 'Desktop' | 'Mobile' | 'Tablet' {
  if (typeof window === 'undefined') return 'Desktop'
  const width = window.innerWidth
  if (width < 640) return 'Mobile'
  if (width < 1024) return 'Tablet'
  return 'Desktop'
}
