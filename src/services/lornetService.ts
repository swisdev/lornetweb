import {
  INITIAL_ACTIVITY_LOG,
  INITIAL_ADMIN_GRANTS,
  INITIAL_PROJECTS,
} from '../data/seedData'
import {
  OWNER_EMAIL,
  STORAGE_KEYS,
  isOwnerEmail,
  normalizeEmail,
} from '../lib/constants'
import type {
  ActivityLogEntry,
  AdminGrant,
  Project,
  ProjectPingInfo,
  UserRole,
} from '../types/lornet'
import { supabase } from './supabase'

export async function signInWithPassword(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email, password })
}

export async function signUpWithPassword(email: string, password: string, displayName: string) {
  return supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
      data: { display_name: displayName },
    },
  })
}

export async function signOutFromSupabase(): Promise<void> {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

const PING_TIMEOUT_MS = 6500
const MAX_PING_HISTORY = 24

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

export async function saveSharedProject(project: Project): Promise<void> {
  const { error } = await supabase.from('lornet_projects').upsert(toProjectRow(project))
  if (error) throw error
}

function toProjectRow(project: Project) {
  return {
    id: project.id,
    slug: project.slug,
    title: project.title,
    url: project.url,
    description: project.description,
    category: project.category,
    status: project.status,
    tags: project.tags,
    accent: project.accent,
    featured: project.featured ?? false,
    version: project.version,
    visits: project.visits,
    created_at: project.createdAt,
    updated_at: project.updatedAt,
  }
}

function fromProjectRow(row: Record<string, unknown>): Project {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    url: String(row.url),
    description: String(row.description ?? ''),
    category: row.category as Project['category'],
    status: row.status as Project['status'],
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    accent: row.accent as Project['accent'],
    featured: Boolean(row.featured),
    version: String(row.version ?? 'v1.0'),
    visits: Number(row.visits ?? 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }
}

export async function fetchSharedProjects(): Promise<Project[]> {
  const { data, error } = await supabase.from('lornet_projects').select('*').order('created_at')
  if (error) throw error
  return (data ?? []).map((row) => fromProjectRow(row as Record<string, unknown>))
}

export async function deleteSharedProject(id: string): Promise<void> {
  const { data, error } = await supabase
    .from('lornet_projects')
    .delete()
    .eq('id', id)
    .select('id')
  if (error) throw error
  if (!data?.some((row) => row.id === id)) {
    throw new Error('The backend did not confirm the delete. Check that this account has admin access.')
  }
}

export function loadAdminGrants(): AdminGrant[] {
  return [{ ...INITIAL_ADMIN_GRANTS[0], email: OWNER_EMAIL, role: 'owner' }]
}

export async function fetchSharedAdminGrants(): Promise<AdminGrant[]> {
  const { data, error } = await supabase.from('lornet_admin_grants').select('*').order('email')
  if (error) {
    if (error.code === '42501') return loadAdminGrants()
    throw error
  }
  const remote = (data ?? []).map((row) => ({
    id: String(row.email),
    email: String(row.email),
    label: String(row.label),
    grantedBy: String(row.granted_by),
    grantedAt: String(row.granted_at),
    lastActiveAt: String(row.last_active_at),
    role: 'admin' as const,
  }))
  return [
    { ...INITIAL_ADMIN_GRANTS[0], email: OWNER_EMAIL, role: 'owner' },
    ...remote.filter((entry) => !isOwnerEmail(entry.email)),
  ]
}

export async function grantSharedAdmin(email: string, label = 'Admin'): Promise<void> {
  const { error } = await supabase.rpc('lornet_grant_admin', { p_email: email, p_label: label })
  if (error) throw error
}

export async function revokeSharedAdmin(email: string): Promise<void> {
  const { error } = await supabase.rpc('lornet_revoke_admin', { p_email: email })
  if (error) throw error
}

export function saveAdminGrants(admins: AdminGrant[]): void {
  safeWrite(STORAGE_KEYS.admins, admins)
}

export function loadActivityLog(): ActivityLogEntry[] {
  return safeRead<ActivityLogEntry[]>(STORAGE_KEYS.activity, INITIAL_ACTIVITY_LOG)
}

export async function fetchSharedActivityLog(): Promise<ActivityLogEntry[]> {
  const { data, error } = await supabase
    .from('lornet_activity_log')
    .select('*')
    .order('timestamp', { ascending: false })
    .limit(500)
  if (error) {
    if (error.code === '42501') return []
    throw error
  }
  return (data ?? []).map((row) => ({
    id: String(row.id),
    userIdentifier: String(row.user_identifier),
    isGuest: Boolean(row.is_guest),
    accountStatus: row.account_status as UserRole,
    timestamp: String(row.timestamp),
    pageOrProject: String(row.page_or_project),
    action: row.action as ActivityLogEntry['action'],
    details: String(row.details ?? ''),
    sessionDurationSec: Number(row.session_duration_sec ?? 1),
    referrer: String(row.referrer ?? 'Direct'),
    device: row.device as ActivityLogEntry['device'],
  }))
}

export async function recordSharedActivity(entry: Omit<ActivityLogEntry, 'id' | 'userIdentifier' | 'isGuest' | 'accountStatus' | 'timestamp'>): Promise<void> {
  const { error } = await supabase.rpc('lornet_record_activity', {
    p_guest_id: getOrCreateGuestSessionId(),
    p_page_or_project: entry.pageOrProject,
    p_action: entry.action,
    p_details: entry.details,
    p_session_duration_sec: entry.sessionDurationSec,
    p_referrer: entry.referrer,
    p_device: entry.device,
  })
  if (error) console.error('Could not record Lornet activity:', error.message)
}

export async function recordSharedProjectLaunch(id: string): Promise<void> {
  const { error } = await supabase.rpc('lornet_record_launch', { p_project_id: id })
  if (error) console.error('Could not record Lornet project launch:', error.message)
}

export async function toggleSharedBookmark(projectId: string, saved: boolean): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return
  const query = saved
    ? supabase.from('lornet_bookmarks').insert({ user_id: user.id, project_id: projectId })
    : supabase.from('lornet_bookmarks').delete().eq('user_id', user.id).eq('project_id', projectId)
  const { error } = await query
  if (error && error.code !== '23505') console.error('Could not sync bookmark:', error.message)
}

export async function fetchSharedBookmarks(): Promise<string[]> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []
  const { data, error } = await supabase.from('lornet_bookmarks').select('project_id').eq('user_id', user.id)
  if (error) throw error
  return (data ?? []).map((row) => String(row.project_id))
}

export function saveActivityLog(entries: ActivityLogEntry[]): void {
  safeWrite(STORAGE_KEYS.activity, entries.slice(0, 250))
}

export function loadPingMap(): Record<string, ProjectPingInfo> {
  return safeRead<Record<string, ProjectPingInfo>>(STORAGE_KEYS.pings, {})
}

export function savePingMap(map: Record<string, ProjectPingInfo>): void {
  safeWrite(STORAGE_KEYS.pings, map)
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

export interface StoredCredential {
  email: string
  displayName: string
  salt: string
  passwordHash: string
  createdAt: string
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function generateSalt(): string {
  const bytes = new Uint8Array(16)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256)
    }
  }
  return bytesToHex(bytes)
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input)
    const digest = await crypto.subtle.digest('SHA-256', encoded)
    return bytesToHex(new Uint8Array(digest))
  }
  // Deterministic fallback hash only if Web Crypto Subtle is unavailable
  let h1 = 0xdeadbeef ^ input.length
  let h2 = 0x41c6ce57 ^ input.length
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`
}

export function loadCredentials(): Record<string, StoredCredential> {
  return safeRead<Record<string, StoredCredential>>(STORAGE_KEYS.credentials, {})
}

export async function registerCredential(
  rawEmail: string,
  password: string,
  displayName?: string,
): Promise<{ ok: boolean; error?: string; displayName?: string }> {
  const email = normalizeEmail(rawEmail)
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' }
  }
  if (password.length < 8) {
    return { ok: false, error: 'Password must be at least 8 characters long.' }
  }

  const creds = loadCredentials()
  if (creds[email]) {
    return {
      ok: false,
      error: 'An account with this email already exists. Switch to Sign In.',
    }
  }

  const salt = generateSalt()
  const passwordHash = await hashPassword(password, salt)
  const cleanName = displayName?.trim() || ''

  creds[email] = {
    email,
    displayName: cleanName,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  }
  safeWrite(STORAGE_KEYS.credentials, creds)
  return { ok: true, displayName: cleanName || undefined }
}

export async function verifyCredential(
  rawEmail: string,
  password: string,
): Promise<{ ok: boolean; error?: string; displayName?: string }> {
  const email = normalizeEmail(rawEmail)
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' }
  }
  if (!password) {
    return { ok: false, error: 'Please enter your password.' }
  }

  const creds = loadCredentials()
  const existing = creds[email]
  if (!existing) {
    return {
      ok: false,
      error:
        'No account found for this email. Switch to Create Account to set a password.',
    }
  }

  const candidateHash = await hashPassword(password, existing.salt)
  if (candidateHash !== existing.passwordHash) {
    return { ok: false, error: 'Incorrect email or password.' }
  }

  return { ok: true, displayName: existing.displayName || undefined }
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
  if (isOwnerEmail(normalized)) return 'owner'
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

export function detectReferrerLabel(): string {
  if (typeof document === 'undefined' || !document.referrer) return 'Direct'
  try {
    const refUrl = new URL(document.referrer)
    if (
      typeof window !== 'undefined' &&
      refUrl.hostname === window.location.hostname
    ) {
      return 'Direct'
    }
    return refUrl.hostname.replace(/^www\./, '') || 'Direct'
  } catch {
    return 'Direct'
  }
}

/**
 * Performs a real browser reachability check against a target URL using no-cors fetch.
 * - Resolves when the server responds (opaque or standard response) -> "Website is up"
 * - Rejects on DNS failure, connection refusal, offline state, or timeout -> "No response · Down"
 */
export async function pingWebsite(
  rawUrl: string,
): Promise<{ ok: boolean; ms: number | null; label: string }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, ms: null, label: 'Browser offline' }
  }

  let target: URL
  try {
    target = new URL(rawUrl)
  } catch {
    return { ok: false, ms: null, label: 'Invalid URL' }
  }

  // Add cache-busting query param so browser returns fresh response instead of cached entry
  const probeUrl = target.toString()
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), PING_TIMEOUT_MS)
  const start = performance.now()

  try {
    await fetch(probeUrl, {
      method: 'GET',
      mode: 'no-cors',
      cache: 'no-store',
      signal: controller.signal,
    })
    const ms = Math.max(1, Math.round(performance.now() - start))
    return { ok: true, ms, label: 'Website is up' }
  } catch {
    return { ok: false, ms: null, label: 'No response · Down' }
  } finally {
    window.clearTimeout(timer)
  }
}

export function appendPingHistory(
  existing: ProjectPingInfo | undefined,
  result: { ok: boolean; ms: number | null; label: string },
): ProjectPingInfo {
  const checkedAt = new Date().toISOString()
  const nextHistory = [
    ...(existing?.history ?? []),
    { at: checkedAt, ok: result.ok, ms: result.ms },
  ].slice(-MAX_PING_HISTORY)

  return {
    state: result.ok ? 'up' : 'down',
    label: result.label,
    lastCheckedAt: checkedAt,
    responseTimeMs: result.ms,
    history: nextHistory,
  }
}

/**
 * Computes accurate uptime percentage strictly from actual recorded ping checks.
 * Returns null if no checks have completed yet.
 */
export function calculateProjectUptime(
  pingInfo: ProjectPingInfo | undefined,
): number | null {
  if (!pingInfo || pingInfo.history.length === 0) return null
  const upCount = pingInfo.history.filter((entry) => entry.ok).length
  return (upCount / pingInfo.history.length) * 100
}

/**
 * Computes aggregate live status & exact uptime percentage across monitored projects.
 */
export function calculateOverallUptime(
  projects: Project[],
  pingMap: Record<string, ProjectPingInfo>,
): {
  monitoredCount: number
  checkedCount: number
  upCount: number
  downCount: number
  checkingCount: number
  maintenanceCount: number
  betaCount: number
  currentOnlinePct: number | null
  historicalUptimePct: number | null
} {
  const monitored = projects.filter((p) => p.status !== 'Archived')
  let checkedCount = 0
  let upCount = 0
  let downCount = 0
  let checkingCount = 0
  let totalChecks = 0
  let totalOkChecks = 0

  for (const project of monitored) {
    const info = pingMap[project.id]
    if (!info || info.state === 'idle' || info.state === 'checking') {
      checkingCount += 1
      continue
    }
    checkedCount += 1
    if (info.state === 'up') upCount += 1
    else if (info.state === 'down') downCount += 1

    for (const h of info.history) {
      totalChecks += 1
      if (h.ok) totalOkChecks += 1
    }
  }

  return {
    monitoredCount: monitored.length,
    checkedCount,
    upCount,
    downCount,
    checkingCount,
    maintenanceCount: monitored.filter((p) => p.status === 'Maintenance').length,
    betaCount: monitored.filter((p) => p.status === 'Beta').length,
    currentOnlinePct: checkedCount > 0 ? (upCount / checkedCount) * 100 : null,
    historicalUptimePct:
      totalChecks > 0 ? (totalOkChecks / totalChecks) * 100 : null,
  }
}
