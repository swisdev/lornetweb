import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { OWNER_EMAIL, isOwnerEmail, normalizeEmail } from '../lib/constants'
import {
  displayNameFromEmail,
  getInitials,
  normalizeExternalUrl,
  slugify,
} from '../lib/format'
import {
  appendPingHistory,
  detectDeviceType,
  detectReferrerLabel,
  deleteSharedProject,
  fetchSharedActivityLog,
  fetchSharedAdminGrants,
  fetchSharedBookmarks,
  fetchSharedProjects,
  getOrCreateGuestSessionId,
  grantSharedAdmin,
  loadActivityLog,
  loadAdminGrants,
  loadBannerDismissed,
  loadBookmarks,
  loadPingMap,
  loadProjects,
  pingWebsite,
  recordSharedActivity,
  recordSharedProjectLaunch,
  revokeSharedAdmin,
  resolveUserRole,
  signInWithPassword,
  signOutFromSupabase,
  signUpWithPassword,
  saveActivityLog,
  saveAdminGrants,
  saveBannerDismissed,
  saveBookmarks,
  saveSharedProject,
  savePingMap,
  saveProjects,
  toggleSharedBookmark,
} from '../services/lornetService'
import { supabase } from '../services/supabase'
import type {
  ActivityActionType,
  ActivityLogEntry,
  AdminGrant,
  AdminTab,
  AppView,
  Project,
  ProjectDraft,
  ProjectPingInfo,
  ProjectStatus,
  ToastItem,
  UserSession,
} from '../types/lornet'

const AUTO_PING_INTERVAL_MS = 60_000

interface ActionResult {
  ok: boolean
  error?: string
}

interface LornetContextValue {
  projects: Project[]
  admins: AdminGrant[]
  activityLog: ActivityLogEntry[]
  pingMap: Record<string, ProjectPingInfo>
  isPingingAll: boolean
  pingProject: (id: string) => Promise<void>
  pingAllProjects: (manual?: boolean) => Promise<void>
  session: UserSession
  bookmarks: string[]
  view: AppView
  setView: (view: AppView) => void
  adminTab: AdminTab
  setAdminTab: (tab: AdminTab) => void
  authModalOpen: boolean
  authModalMode: 'signin' | 'signup'
  openAuthModal: (mode?: 'signin' | 'signup') => void
  closeAuthModal: () => void
  bannerDismissed: boolean
  dismissBanner: () => void
  canAccessAdmin: boolean
  isOwner: boolean
  signIn: (email: string, password: string) => Promise<ActionResult>
  signUp: (
    email: string,
    password: string,
    displayName?: string,
  ) => Promise<ActionResult>
  signOut: () => void
  toggleBookmark: (projectId: string) => void
  recordProjectLaunch: (project: Project, source: string) => void
  createProject: (draft: ProjectDraft) => ActionResult
  updateProject: (id: string, draft: ProjectDraft) => ActionResult
  setProjectStatus: (id: string, status: ProjectStatus) => ActionResult
  deleteProject: (id: string) => ActionResult
  grantAdmin: (email: string, label?: string) => ActionResult
  revokeAdmin: (email: string) => ActionResult
  recordActivity: (
    action: ActivityActionType,
    pageOrProject: string,
    details: string,
  ) => void
  toasts: ToastItem[]
  dismissToast: (id: string) => void
  pushToast: (toast: Omit<ToastItem, 'id'>) => void
}

const LornetContext = createContext<LornetContextValue | null>(null)

function buildGuestSession(sessionId: string): UserSession {
  return {
    id: sessionId,
    email: null,
    displayName: 'Guest Visitor',
    role: 'guest',
    isAuthenticated: false,
    signedInAt: new Date().toISOString(),
    sessionId,
    avatarInitials: 'GV',
  }
}

function buildAuthSession(
  email: string,
  admins: AdminGrant[],
  sessionId: string,
  customName?: string,
): UserSession {
  const normalized = normalizeEmail(email)
  const role = resolveUserRole(normalized, admins)
  const name =
    customName?.trim() ||
    (isOwnerEmail(normalized) ? 'Lornet Owner' : displayNameFromEmail(normalized))
  return {
    id: `usr_${slugify(normalized)}`,
    email: normalized,
    displayName: name,
    role,
    isAuthenticated: true,
    signedInAt: new Date().toISOString(),
    sessionId,
    avatarInitials: getInitials(name),
  }
}

export function LornetProvider({ children }: { children: ReactNode }) {
  const [guestSessionId] = useState<string>(() => getOrCreateGuestSessionId())
  const mountedAtRef = useRef<number>(0)
  const initialLoggedRef = useRef<boolean>(false)
  const projectsRef = useRef<Project[]>([])

  const [projects, setProjects] = useState<Project[]>(() => loadProjects())
  const [admins, setAdmins] = useState<AdminGrant[]>(() => loadAdminGrants())
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>(() =>
    loadActivityLog(),
  )
  const [pingMap, setPingMap] = useState<Record<string, ProjectPingInfo>>(() =>
    loadPingMap(),
  )
  const [isPingingAll, setIsPingingAll] = useState(false)
  const [sessionEmail, setSessionEmail] = useState<string | null>(null)
  const [authDisplayName, setAuthDisplayName] = useState<string | undefined>()
  const [view, setViewState] = useState<AppView>('hub')
  const [adminTab, setAdminTab] = useState<AdminTab>('overview')
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>(
    'signin',
  )
  const [bannerDismissed, setBannerDismissed] = useState<boolean>(() =>
    loadBannerDismissed(),
  )
  const [toasts, setToasts] = useState<ToastItem[]>([])

  useEffect(() => {
    mountedAtRef.current = Date.now()
  }, [])

  useEffect(() => {
    let active = true
    const applyAuthSession = (authSession: { user?: { email?: string; user_metadata?: Record<string, unknown> } } | null) => {
      if (!active) return
      setSessionEmail(authSession?.user?.email ? normalizeEmail(authSession.user.email) : null)
      const name = authSession?.user?.user_metadata?.display_name
      setAuthDisplayName(typeof name === 'string' && name.trim() ? name.trim() : undefined)
    }

    void supabase.auth.getSession().then(({ data }) => applyAuthSession(data.session))
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, authSession) => {
      applyAuthSession(authSession)
    })

    void Promise.all([
      fetchSharedProjects(),
      fetchSharedAdminGrants(),
      fetchSharedActivityLog(),
    ]).then(([remoteProjects, remoteAdmins, remoteActivity]) => {
      if (!active) return
      if (remoteProjects.length > 0) setProjects(remoteProjects)
      setAdmins(remoteAdmins)
      setActivityLog(remoteActivity)
    }).catch((error: unknown) => {
      console.error('Could not load shared Lornet data:', error)
    })

    const channel = supabase
      .channel('lornet-shared-state')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lornet_projects' }, () => {
        void fetchSharedProjects().then((rows) => { if (active) setProjects(rows) })
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lornet_admin_grants' }, () => {
        void fetchSharedAdminGrants().then((rows) => { if (active) setAdmins(rows) })
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'lornet_activity_log' }, () => {
        void fetchSharedActivityLog().then((rows) => { if (active) setActivityLog(rows) })
      })
      .subscribe()

    return () => {
      active = false
      authListener.subscription.unsubscribe()
      void supabase.removeChannel(channel)
    }
  }, [])

  useEffect(() => {
    projectsRef.current = projects
  }, [projects])

  const session = useMemo<UserSession>(() => {
    if (!sessionEmail) return buildGuestSession(guestSessionId)
    return buildAuthSession(
      sessionEmail,
      admins,
      guestSessionId,
      authDisplayName,
    )
  }, [sessionEmail, admins, guestSessionId, authDisplayName])

  const bookmarkScope = session.email ?? session.sessionId
  const [bookmarksMap, setBookmarksMap] = useState<Record<string, string[]>>(() => ({
    [sessionEmail ?? guestSessionId]: loadBookmarks(sessionEmail ?? guestSessionId),
  }))
  const bookmarks = useMemo(
    () => bookmarksMap[bookmarkScope] ?? loadBookmarks(bookmarkScope),
    [bookmarksMap, bookmarkScope],
  )

  useEffect(() => {
    const email = session.email
    if (!email) return
    void fetchSharedBookmarks().then((ids) => {
      setBookmarksMap((prev) => ({ ...prev, [email]: ids }))
      saveBookmarks(email, ids)
    }).catch((error: unknown) => console.error('Could not load shared bookmarks:', error))
  }, [session.email])

  const canAccessAdmin = session.role === 'owner' || session.role === 'admin'
  const isOwner = session.role === 'owner'

  useEffect(() => {
    if (!sessionEmail) return
    void fetchSharedAdminGrants().then(setAdmins).catch((error: unknown) => console.error('Could not refresh admin roles:', error))
    if (canAccessAdmin) {
      void fetchSharedActivityLog().then(setActivityLog).catch((error: unknown) => console.error('Could not refresh activity log:', error))
    }
  }, [sessionEmail, canAccessAdmin])

  const effectiveView: AppView = canAccessAdmin ? view : 'hub'
  const effectiveAdminTab: AdminTab =
    adminTab === 'roles' && !isOwner ? 'overview' : adminTab

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `tst_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
    }, 4200)
  }, [])

  const recordActivity = useCallback(
    (action: ActivityActionType, pageOrProject: string, details: string) => {
      const elapsedSec =
        mountedAtRef.current > 0
          ? Math.max(1, Math.floor((Date.now() - mountedAtRef.current) / 1000))
          : 1
      const entry: ActivityLogEntry = {
        id: `act_${Date.now()}_${Math.random().toString(16).slice(2, 5)}`,
        userIdentifier: session.email ?? session.sessionId,
        isGuest: !session.isAuthenticated,
        accountStatus: session.role,
        timestamp: new Date().toISOString(),
        pageOrProject,
        action,
        details,
        sessionDurationSec: elapsedSec,
        referrer: detectReferrerLabel(),
        device: detectDeviceType(),
      }
      void recordSharedActivity(entry)
      setActivityLog((prev) => {
        const next = [entry, ...prev].slice(0, 250)
        saveActivityLog(next)
        return next
      })
    },
    [session],
  )

  // Log the initial real visit once per mount
  useEffect(() => {
    if (initialLoggedRef.current) return
    initialLoggedRef.current = true
    const entry: ActivityLogEntry = {
      id: `act_${Date.now()}_${Math.random().toString(16).slice(2, 5)}`,
      userIdentifier: session.email ?? session.sessionId,
      isGuest: !session.isAuthenticated,
      accountStatus: session.role,
      timestamp: new Date().toISOString(),
      pageOrProject: 'Project Hub',
      action: 'Page View',
      details: 'Opened Lornet project hub',
      sessionDurationSec: 1,
      referrer: detectReferrerLabel(),
      device: detectDeviceType(),
    }
    void recordSharedActivity(entry)
    setActivityLog((prev) => {
      const next = [entry, ...prev].slice(0, 250)
      saveActivityLog(next)
      return next
    })
  }, [session.email, session.isAuthenticated, session.role, session.sessionId])

  // Real automatic ping for a single website
  const pingSingleUrl = useCallback(async (projectId: string, url: string) => {
    setPingMap((prev) => {
      const existing = prev[projectId]
      return {
        ...prev,
        [projectId]: {
          state: 'checking',
          label: 'Checking…',
          lastCheckedAt: existing?.lastCheckedAt ?? null,
          responseTimeMs: existing?.responseTimeMs ?? null,
          history: existing?.history ?? [],
        },
      }
    })

    const result = await pingWebsite(url)
    setPingMap((prev) => {
      const next = {
        ...prev,
        [projectId]: appendPingHistory(prev[projectId], result),
      }
      savePingMap(next)
      return next
    })

    // Keep Up / Live / Down status badge accurately synced with live reachability
    // (preserve deliberate manual statuses like Maintenance, Beta, and Archived,
    // and avoid flipping sites to Down when the user's browser itself is offline)
    if (result.label !== 'Browser offline') {
      if (canAccessAdmin) {
        const current = projectsRef.current.find((item) => item.id === projectId)
        if (current && ['Up', 'Live', 'Down'].includes(current.status)) {
          const nextStatus: ProjectStatus = result.ok
            ? current.status === 'Live' ? 'Live' : 'Up'
            : 'Down'
          if (current.status !== nextStatus) {
            void saveSharedProject({ ...current, status: nextStatus, updatedAt: new Date().toISOString() })
              .catch((error: unknown) => console.error('Could not sync ping status:', error))
          }
        }
      }
      setProjects((prev) => {
        let changed = false
        const next = prev.map((item) => {
          if (item.id !== projectId) return item
          if (
            item.status !== 'Up' &&
            item.status !== 'Live' &&
            item.status !== 'Down'
          ) {
            return item
          }
          const targetStatus: ProjectStatus = result.ok
            ? item.status === 'Live'
              ? 'Live'
              : 'Up'
            : 'Down'
          if (item.status === targetStatus) return item
          changed = true
          return {
            ...item,
            status: targetStatus,
            updatedAt: new Date().toISOString(),
          }
        })
        if (changed) {
          saveProjects(next)
          return next
        }
        return prev
      })
    }

    return result
  }, [canAccessAdmin])

  const pingProject = useCallback(
    async (id: string) => {
      const target = projectsRef.current.find((p) => p.id === id)
      if (!target) return
      const result = await pingSingleUrl(target.id, target.url)
      recordActivity(
        'Ping Check',
        target.title,
        result.ok
          ? `Website is up (${result.ms}ms)`
          : `${result.label}`,
      )
      pushToast({
        title: result.ok ? `${target.title} is up` : `${target.title} did not respond`,
        description: result.ok ? `Responded in ${result.ms}ms` : result.label,
        tone: result.ok ? 'success' : 'danger',
      })
    },
    [pingSingleUrl, pushToast, recordActivity],
  )

  const pingAllProjects = useCallback(
    async (manual = false) => {
      const active = projectsRef.current.filter((p) => p.status !== 'Archived')
      if (active.length === 0) return

      setIsPingingAll(true)
      const results = await Promise.all(
        active.map((project) => pingSingleUrl(project.id, project.url)),
      )
      setIsPingingAll(false)

      if (manual) {
        const up = results.filter((r) => r.ok).length
        const down = results.length - up
        pushToast({
          title: `Checked ${results.length} websites`,
          description:
            down === 0
              ? `All ${up} websites responded.`
              : `${up} up · ${down} no response.`,
          tone: down === 0 ? 'success' : 'warning',
        })
      }
    },
    [pingSingleUrl, pushToast],
  )

  // Automatically ping all active websites on initial load and every 60s
  useEffect(() => {
    const startTimer = window.setTimeout(() => {
      void pingAllProjects(false)
    }, 120)

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void pingAllProjects(false)
      }
    }, AUTO_PING_INTERVAL_MS)

    return () => {
      window.clearTimeout(startTimer)
      window.clearInterval(interval)
    }
  }, [pingAllProjects])

  const setView = useCallback(
    (nextView: AppView) => {
      if (nextView === 'admin' && !canAccessAdmin) {
        pushToast({
          title: 'Sign in required',
          description: 'Sign in with an authorized account to access the Admin Portal.',
          tone: 'warning',
        })
        setAuthModalMode('signin')
        setAuthModalOpen(true)
        return
      }
      setViewState(nextView)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      recordActivity(
        'Page View',
        nextView === 'admin' ? 'Admin Portal' : 'Project Hub',
        nextView === 'admin'
          ? 'Opened Admin Portal'
          : 'Returned to Project Hub',
      )
    },
    [canAccessAdmin, pushToast, recordActivity],
  )

  const openAuthModal = useCallback((mode: 'signin' | 'signup' = 'signin') => {
    setAuthModalMode(mode)
    setAuthModalOpen(true)
  }, [])

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false)
  }, [])

  const dismissBanner = useCallback(() => {
    setBannerDismissed(true)
    saveBannerDismissed()
  }, [])

  const completeAuthSession = useCallback(
    (email: string, action: 'Sign In' | 'Account Created', customName?: string) => {
      const nextSession = buildAuthSession(
        email,
        admins,
        guestSessionId,
        customName,
      )
      setSessionEmail(email)
      setAuthDisplayName(customName)
      setAuthModalOpen(false)

      if (nextSession.role === 'owner' || nextSession.role === 'admin') {
        setAdmins((prev) => {
          const updated = prev.map((entry) =>
            normalizeEmail(entry.email) === email
              ? { ...entry, lastActiveAt: new Date().toISOString() }
              : entry,
          )
          saveAdminGrants(updated)
          return updated
        })
      }

      const roleLabel =
        nextSession.role === 'owner'
          ? 'Owner'
          : nextSession.role === 'admin'
            ? 'Admin'
            : 'Member'

      setActivityLog((prev) => {
        const entry: ActivityLogEntry = {
          id: `act_${Date.now()}_${Math.random().toString(16).slice(2, 5)}`,
          userIdentifier: email,
          isGuest: false,
          accountStatus: nextSession.role,
          timestamp: new Date().toISOString(),
          pageOrProject: 'Account',
          action: 'Sign In',
          details:
            action === 'Account Created'
              ? `Created account & signed in (${roleLabel})`
              : `Signed in (${roleLabel})`,
          sessionDurationSec: 1,
          referrer: detectReferrerLabel(),
          device: detectDeviceType(),
        }
        void recordSharedActivity(entry)
        const next = [entry, ...prev].slice(0, 250)
        saveActivityLog(next)
        return next
      })

      pushToast({
        title:
          action === 'Account Created'
            ? `Account created (${roleLabel})`
            : `Signed in as ${roleLabel}`,
        description: email,
        tone: 'success',
      })
    },
    [admins, guestSessionId, pushToast],
  )

  const signIn = useCallback(
    async (rawEmail: string, password: string): Promise<ActionResult> => {
      const email = normalizeEmail(rawEmail)
      const { data, error } = await signInWithPassword(email, password)
      if (error || !data.user) {
        return { ok: false, error: error?.message ?? 'Could not sign in.' }
      }
      const displayName = data.user.user_metadata?.display_name
      completeAuthSession(email, 'Sign In', typeof displayName === 'string' ? displayName : undefined)
      return { ok: true }
    },
    [completeAuthSession],
  )

  const signUp = useCallback(
    async (
      rawEmail: string,
      password: string,
      customName?: string,
    ): Promise<ActionResult> => {
      const email = normalizeEmail(rawEmail)
      const { data, error } = await signUpWithPassword(email, password, customName?.trim() ?? '')
      if (error || !data.user) {
        return { ok: false, error: error?.message ?? 'Could not create account.' }
      }
      if (!data.session) {
        return {
          ok: false,
          error: 'Account created. Check your email to confirm it, then sign in.',
        }
      }
      completeAuthSession(email, 'Account Created', customName)
      return { ok: true }
    },
    [completeAuthSession],
  )

  const signOut = useCallback(() => {
    const previousEmail = session.email
    const previousRole = session.role
    if (previousEmail) {
      setActivityLog((prev) => {
        const entry: ActivityLogEntry = {
          id: `act_${Date.now()}_${Math.random().toString(16).slice(2, 5)}`,
          userIdentifier: previousEmail,
          isGuest: false,
          accountStatus: previousRole,
          timestamp: new Date().toISOString(),
          pageOrProject: 'Account',
          action: 'Sign Out',
          details: 'Signed out of session',
          sessionDurationSec:
            mountedAtRef.current > 0
              ? Math.max(1, Math.floor((Date.now() - mountedAtRef.current) / 1000))
              : 1,
          referrer: detectReferrerLabel(),
          device: detectDeviceType(),
        }
        void recordSharedActivity(entry)
        const next = [entry, ...prev].slice(0, 250)
        saveActivityLog(next)
        return next
      })
    }
    setSessionEmail(null)
    void signOutFromSupabase().catch((error: unknown) => console.error('Could not sign out:', error))
    setViewState('hub')
    pushToast({
      title: 'Signed out',
      description: 'You are now browsing as a guest.',
      tone: 'neutral',
    })
  }, [session.email, session.role, pushToast])

  const toggleBookmark = useCallback(
    (projectId: string) => {
      const target = projects.find((item) => item.id === projectId)
      const current = bookmarksMap[bookmarkScope] ?? loadBookmarks(bookmarkScope)
      const exists = current.includes(projectId)
      const next = exists
        ? current.filter((id) => id !== projectId)
        : [...current, projectId]
      saveBookmarks(bookmarkScope, next)
      void toggleSharedBookmark(projectId, !exists)
      setBookmarksMap((prev) => ({
        ...prev,
        [bookmarkScope]: next,
      }))
      if (target) {
        recordActivity(
          'Bookmark',
          target.title,
          exists
            ? 'Removed project from bookmarks'
            : 'Saved project to bookmarks',
        )
        pushToast({
          title: exists ? 'Bookmark removed' : 'Bookmarked project',
          description: target.title,
          tone: 'neutral',
        })
      }
    },
    [bookmarkScope, bookmarksMap, projects, pushToast, recordActivity],
  )

  const recordProjectLaunch = useCallback(
    (project: Project, source: string) => {
      void recordSharedProjectLaunch(project.id)
      setProjects((prev) => {
        const next = prev.map((item) =>
          item.id === project.id ? { ...item, visits: item.visits + 1 } : item,
        )
        return next
      })
      recordActivity(
        'Project Launch',
        project.title,
        `Opened ${project.url} from ${source}`,
      )
    },
    [recordActivity],
  )

  const createProject = useCallback(
    (draft: ProjectDraft): ActionResult => {
      if (!canAccessAdmin) {
        return { ok: false, error: 'Unauthorized: admin access required.' }
      }
      const title = draft.title.trim()
      const url = normalizeExternalUrl(draft.url)
      if (!title) return { ok: false, error: 'Website title is required.' }
      if (!url) return { ok: false, error: 'A valid URL is required.' }
      try {
        new URL(url)
      } catch {
        return { ok: false, error: 'Please enter a valid http:// or https:// URL.' }
      }

      const nowIso = new Date().toISOString()
      const project: Project = {
        id: `prj_${Date.now().toString(36)}`,
        slug: slugify(title) || `site-${Date.now().toString(36)}`,
        title,
        url,
        description: draft.description.trim(),
        category: draft.category,
        status: draft.status,
        tags: draft.tags.slice(0, 6),
        accent: draft.accent,
        featured: draft.featured,
        version: draft.version.trim() || 'v1.0',
        visits: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      }

      setProjects((prev) => {
        const next = [project, ...prev]
        saveProjects(next)
        return next
      })
      void saveSharedProject(project).catch((error: unknown) => {
        pushToast({ title: 'Could not save website', description: error instanceof Error ? error.message : 'Backend request failed.', tone: 'danger' })
      })

      recordActivity(
        'Admin Create',
        project.title,
        `Added ${project.url} (${project.status})`,
      )
      pushToast({
        title: 'Website added',
        description: `Pinging ${project.title} now…`,
        tone: 'success',
      })

      if (project.status !== 'Archived') {
        void pingSingleUrl(project.id, project.url)
      }
      return { ok: true }
    },
    [canAccessAdmin, pingSingleUrl, pushToast, recordActivity],
  )

  const updateProject = useCallback(
    (id: string, draft: ProjectDraft): ActionResult => {
      if (!canAccessAdmin) {
        return { ok: false, error: 'Unauthorized: admin access required.' }
      }
      const title = draft.title.trim()
      const url = normalizeExternalUrl(draft.url)
      if (!title) return { ok: false, error: 'Website title is required.' }
      if (!url) return { ok: false, error: 'A valid URL is required.' }
      try {
        new URL(url)
      } catch {
        return { ok: false, error: 'Please enter a valid http:// or https:// URL.' }
      }

      const previous = projectsRef.current.find((p) => p.id === id)
      if (!previous) return { ok: false, error: 'Project not found.' }
      const urlChanged = previous && previous.url !== url

      setProjects((prev) => {
        const next = prev.map((item) =>
          item.id === id
            ? {
                ...item,
                title,
                slug: slugify(title) || item.slug,
                url,
                description: draft.description.trim(),
                category: draft.category,
                status: draft.status,
                tags: draft.tags.slice(0, 6),
                accent: draft.accent,
                featured: draft.featured,
                version: draft.version.trim() || item.version,
                updatedAt: new Date().toISOString(),
              }
            : item,
        )
        saveProjects(next)
        return next
      })
      const updatedProject: Project = {
        ...previous,
        title,
        slug: slugify(title) || previous.slug,
        url,
        description: draft.description.trim(),
        category: draft.category,
        status: draft.status,
        tags: draft.tags.slice(0, 6),
        accent: draft.accent,
        featured: draft.featured,
        version: draft.version.trim() || previous.version,
        updatedAt: new Date().toISOString(),
      }
      void saveSharedProject(updatedProject).catch((error: unknown) => {
        pushToast({ title: 'Could not save website changes', description: error instanceof Error ? error.message : 'Backend request failed.', tone: 'danger' })
      })

      recordActivity(
        'Admin Edit',
        title,
        `Updated entry (${draft.status} · ${draft.version || 'v1.0'})`,
      )
      pushToast({
        title: 'Website updated',
        description: `Saved changes to ${title}.`,
        tone: 'success',
      })

      if (urlChanged && draft.status !== 'Archived') {
        setPingMap((prev) => {
          const copy = { ...prev }
          delete copy[id]
          savePingMap(copy)
          return copy
        })
        void pingSingleUrl(id, url)
      }
      return { ok: true }
    },
    [canAccessAdmin, pingSingleUrl, pushToast, recordActivity],
  )

  const setProjectStatus = useCallback(
    (id: string, status: ProjectStatus): ActionResult => {
      if (!canAccessAdmin) {
        return { ok: false, error: 'Unauthorized: admin access required.' }
      }
      const target = projectsRef.current.find((p) => p.id === id)
      if (!target) return { ok: false, error: 'Project not found.' }

      setProjects((prev) => {
        const next = prev.map((item) =>
          item.id === id
            ? { ...item, status, updatedAt: new Date().toISOString() }
            : item,
        )
        saveProjects(next)
        return next
      })
      void saveSharedProject({ ...target, status, updatedAt: new Date().toISOString() }).catch((error: unknown) => {
        pushToast({ title: 'Could not save website status', description: error instanceof Error ? error.message : 'Backend request failed.', tone: 'danger' })
      })

      recordActivity(
        'Admin Edit',
        target.title,
        `Changed status from ${target.status} to ${status}`,
      )
      pushToast({
        title: 'Status updated',
        description: `${target.title} set to ${status}.`,
        tone: status === 'Down' ? 'danger' : status === 'Maintenance' ? 'warning' : 'success',
      })
      return { ok: true }
    },
    [canAccessAdmin, pushToast, recordActivity],
  )

  const deleteProject = useCallback(
    (id: string): ActionResult => {
      if (!canAccessAdmin) {
        return { ok: false, error: 'Unauthorized: admin access required.' }
      }
      const target = projects.find((item) => item.id === id)
      setProjects((prev) => {
        const next = prev.filter((item) => item.id !== id)
        saveProjects(next)
        return next
      })
      void deleteSharedProject(id).catch((error: unknown) => {
        pushToast({ title: 'Could not remove website', description: error instanceof Error ? error.message : 'Backend request failed.', tone: 'danger' })
      })
      setPingMap((prev) => {
        const copy = { ...prev }
        delete copy[id]
        savePingMap(copy)
        return copy
      })
      if (target) {
        recordActivity(
          'Admin Delete',
          target.title,
          'Removed website from directory',
        )
        pushToast({
          title: 'Website deleted',
          description: `${target.title} was removed.`,
          tone: 'danger',
        })
      }
      return { ok: true }
    },
    [canAccessAdmin, projects, pushToast, recordActivity],
  )

  const grantAdmin = useCallback(
    (rawEmail: string, label?: string): ActionResult => {
      if (!isOwner) {
        return { ok: false, error: 'Only the Owner can grant admin access.' }
      }
      const email = normalizeEmail(rawEmail)
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return { ok: false, error: 'Enter a valid email address.' }
      }
      if (isOwnerEmail(email)) {
        return { ok: false, error: 'This email is already the Owner account.' }
      }
      if (admins.some((entry) => normalizeEmail(entry.email) === email)) {
        return { ok: false, error: 'This email already has Admin access.' }
      }

      const nowIso = new Date().toISOString()
      const newEntry: AdminGrant = {
        id: `adm_${Date.now().toString(36)}`,
        email,
        label: label?.trim() || 'Admin',
        grantedBy: OWNER_EMAIL,
        grantedAt: nowIso,
        lastActiveAt: nowIso,
        role: 'admin',
      }
      setAdmins((prev) => {
        const next = [...prev, newEntry]
        saveAdminGrants(next)
        return next
      })
      void grantSharedAdmin(email, newEntry.label).then(() => fetchSharedAdminGrants().then(setAdmins)).catch((error: unknown) => {
        void fetchSharedAdminGrants().then(setAdmins)
        pushToast({ title: 'Could not grant admin access', description: error instanceof Error ? error.message : 'Backend request failed.', tone: 'danger' })
      })
      recordActivity('Role Granted', 'Admin Roles', `Granted Admin access to ${email}`)
      pushToast({
        title: 'Admin access granted',
        description: `${email} can now manage websites.`,
        tone: 'success',
      })
      return { ok: true }
    },
    [admins, isOwner, pushToast, recordActivity],
  )

  const revokeAdmin = useCallback(
    (rawEmail: string): ActionResult => {
      if (!isOwner) {
        return { ok: false, error: 'Only the Owner can revoke admin access.' }
      }
      const email = normalizeEmail(rawEmail)
      if (isOwnerEmail(email)) {
        return { ok: false, error: 'The Owner account cannot be modified or removed.' }
      }
      setAdmins((prev) => {
        const next = prev.filter((entry) => normalizeEmail(entry.email) !== email)
        saveAdminGrants(next)
        return next
      })
      void revokeSharedAdmin(email).then(() => fetchSharedAdminGrants().then(setAdmins)).catch((error: unknown) => {
        void fetchSharedAdminGrants().then(setAdmins)
        pushToast({ title: 'Could not revoke admin access', description: error instanceof Error ? error.message : 'Backend request failed.', tone: 'danger' })
      })
      recordActivity('Role Revoked', 'Admin Roles', `Revoked Admin access from ${email}`)
      pushToast({
        title: 'Admin access revoked',
        description: `${email} was reverted to standard member.`,
        tone: 'warning',
      })
      return { ok: true }
    },
    [isOwner, pushToast, recordActivity],
  )

  const value = useMemo<LornetContextValue>(
    () => ({
      projects,
      admins,
      activityLog,
      pingMap,
      isPingingAll,
      pingProject,
      pingAllProjects,
      session,
      bookmarks,
      view: effectiveView,
      setView,
      adminTab: effectiveAdminTab,
      setAdminTab,
      authModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      bannerDismissed,
      dismissBanner,
      canAccessAdmin,
      isOwner,
      signIn,
      signUp,
      signOut,
      toggleBookmark,
      recordProjectLaunch,
      createProject,
      updateProject,
      setProjectStatus,
      deleteProject,
      grantAdmin,
      revokeAdmin,
      recordActivity,
      toasts,
      dismissToast,
      pushToast,
    }),
    [
      projects,
      admins,
      activityLog,
      pingMap,
      isPingingAll,
      pingProject,
      pingAllProjects,
      session,
      bookmarks,
      effectiveView,
      setView,
      effectiveAdminTab,
      authModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      bannerDismissed,
      dismissBanner,
      canAccessAdmin,
      isOwner,
      signIn,
      signUp,
      signOut,
      toggleBookmark,
      recordProjectLaunch,
      createProject,
      updateProject,
      setProjectStatus,
      deleteProject,
      grantAdmin,
      revokeAdmin,
      recordActivity,
      toasts,
      dismissToast,
      pushToast,
    ],
  )

  return (
    <LornetContext.Provider value={value}>{children}</LornetContext.Provider>
  )
}

export function useLornet(): LornetContextValue {
  const ctx = useContext(LornetContext)
  if (!ctx) {
    throw new Error('useLornet must be used within a LornetProvider')
  }
  return ctx
}
