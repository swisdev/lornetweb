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
import {
  SUPER_ADMIN_EMAIL,
  isSuperAdminEmail,
  normalizeEmail,
} from '../lib/constants'
import {
  displayNameFromEmail,
  getInitials,
  normalizeExternalUrl,
  slugify,
} from '../lib/format'
import {
  detectDeviceType,
  getOrCreateGuestSessionId,
  loadActivityLog,
  loadAdminGrants,
  loadBannerDismissed,
  loadBookmarks,
  loadProjects,
  loadStoredSessionEmail,
  resolveUserRole,
  saveActivityLog,
  saveAdminGrants,
  saveBannerDismissed,
  saveBookmarks,
  saveProjects,
  saveStoredSessionEmail,
} from '../services/lornetService'
import type {
  ActivityActionType,
  ActivityLogEntry,
  AdminGrant,
  AdminTab,
  AppView,
  Project,
  ProjectDraft,
  ToastItem,
  UserSession,
} from '../types/lornet'

interface ActionResult {
  ok: boolean
  error?: string
}

interface LornetContextValue {
  projects: Project[]
  admins: AdminGrant[]
  activityLog: ActivityLogEntry[]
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
  isSuperAdmin: boolean
  signIn: (email: string, displayName?: string) => ActionResult
  signOut: () => void
  toggleBookmark: (projectId: string) => void
  createProject: (draft: ProjectDraft) => ActionResult
  updateProject: (id: string, draft: ProjectDraft) => ActionResult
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
    (isSuperAdminEmail(normalized)
      ? 'Lornet Owner'
      : displayNameFromEmail(normalized))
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

  useEffect(() => {
    mountedAtRef.current = Date.now()
  }, [])

  const [projects, setProjects] = useState<Project[]>(() => loadProjects())
  const [admins, setAdmins] = useState<AdminGrant[]>(() => loadAdminGrants())
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>(() =>
    loadActivityLog(),
  )
  const [sessionEmail, setSessionEmail] = useState<string | null>(() =>
    loadStoredSessionEmail(),
  )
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

  const session = useMemo<UserSession>(() => {
    if (!sessionEmail) return buildGuestSession(guestSessionId)
    return buildAuthSession(sessionEmail, admins, guestSessionId)
  }, [sessionEmail, admins, guestSessionId])

  const bookmarkScope = session.email ?? session.sessionId
  const [bookmarksMap, setBookmarksMap] = useState<Record<string, string[]>>(() => ({
    [sessionEmail ?? guestSessionId]: loadBookmarks(sessionEmail ?? guestSessionId),
  }))
  const bookmarks = useMemo(
    () => bookmarksMap[bookmarkScope] ?? loadBookmarks(bookmarkScope),
    [bookmarksMap, bookmarkScope],
  )

  const canAccessAdmin =
    session.role === 'super_admin' || session.role === 'admin'
  const isSuperAdmin = session.role === 'super_admin'

  // Derive guarded view/tab during render to prevent unauthorized views without effect cascades
  const effectiveView: AppView = canAccessAdmin ? view : 'hub'
  const effectiveAdminTab: AdminTab =
    adminTab === 'roles' && !isSuperAdmin ? 'overview' : adminTab

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `tst_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }])
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id))
      }, 4200)
    },
    [],
  )

  const recordActivity = useCallback(
    (action: ActivityActionType, pageOrProject: string, details: string) => {
      const elapsedSec = Math.max(
        18,
        Math.floor((Date.now() - mountedAtRef.current) / 1000),
      )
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
        referrer: 'Direct',
        device: detectDeviceType(),
      }
      setActivityLog((prev) => {
        const next = [entry, ...prev].slice(0, 120)
        saveActivityLog(next)
        return next
      })
    },
    [session],
  )

  const setView = useCallback(
    (nextView: AppView) => {
      if (nextView === 'admin' && !canAccessAdmin) {
        pushToast({
          title: 'Admin access required',
          description: 'Sign in with an authorized admin email to open the portal.',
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
          ? 'Entered Lornet Admin Portal'
          : 'Returned to public Lornet hub',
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

  const signIn = useCallback(
    (rawEmail: string, customName?: string): ActionResult => {
      const email = normalizeEmail(rawEmail)
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return { ok: false, error: 'Please enter a valid email address.' }
      }
      const nextSession = buildAuthSession(
        email,
        admins,
        guestSessionId,
        customName,
      )
      setSessionEmail(email)
      saveStoredSessionEmail(email)
      setAuthModalOpen(false)

      // Update lastActiveAt for admin records
      if (nextSession.role === 'super_admin' || nextSession.role === 'admin') {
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
        nextSession.role === 'super_admin'
          ? 'Super Admin'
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
          pageOrProject: 'Lornet Auth',
          action: 'Sign In',
          details: `Signed in as ${roleLabel}`,
          sessionDurationSec: 25,
          referrer: 'Direct',
          device: detectDeviceType(),
        }
        const next = [entry, ...prev].slice(0, 120)
        saveActivityLog(next)
        return next
      })

      pushToast({
        title: `Signed in as ${roleLabel}`,
        description: email,
        tone: 'success',
      })
      return { ok: true }
    },
    [admins, guestSessionId, pushToast],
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
          pageOrProject: 'Lornet Auth',
          action: 'Sign Out',
          details: 'Ended session and returned to guest mode',
          sessionDurationSec: Math.max(
            20,
            Math.floor((Date.now() - mountedAtRef.current) / 1000),
          ),
          referrer: 'Direct',
          device: detectDeviceType(),
        }
        const next = [entry, ...prev].slice(0, 120)
        saveActivityLog(next)
        return next
      })
    }
    setSessionEmail(null)
    saveStoredSessionEmail(null)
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

  const createProject = useCallback(
    (draft: ProjectDraft): ActionResult => {
      if (!canAccessAdmin) {
        return { ok: false, error: 'Unauthorized: admin access required.' }
      }
      const title = draft.title.trim()
      const url = normalizeExternalUrl(draft.url)
      if (!title) return { ok: false, error: 'Project title is required.' }
      if (!url) return { ok: false, error: 'A valid project URL is required.' }

      const nowIso = new Date().toISOString()
      const project: Project = {
        id: `prj_${Date.now().toString(36)}`,
        slug: slugify(title) || `project-${Date.now().toString(36)}`,
        title,
        url,
        description: draft.description.trim(),
        category: draft.category,
        status: draft.status,
        tags: draft.tags.slice(0, 6),
        accent: draft.accent,
        featured: draft.featured,
        version: draft.version.trim() || 'v1.0.0',
        uptime: draft.status === 'Maintenance' ? '99.10%' : '100%',
        monthlyVisits: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      }

      setProjects((prev) => {
        const next = [project, ...prev]
        saveProjects(next)
        return next
      })
      recordActivity(
        'Admin Create',
        project.title,
        `Added new ${project.status.toLowerCase()} project (${project.category})`,
      )
      pushToast({
        title: 'Project published',
        description: `${project.title} is now live in the Lornet hub.`,
        tone: 'success',
      })
      return { ok: true }
    },
    [canAccessAdmin, pushToast, recordActivity],
  )

  const updateProject = useCallback(
    (id: string, draft: ProjectDraft): ActionResult => {
      if (!canAccessAdmin) {
        return { ok: false, error: 'Unauthorized: admin access required.' }
      }
      const title = draft.title.trim()
      const url = normalizeExternalUrl(draft.url)
      if (!title) return { ok: false, error: 'Project title is required.' }
      if (!url) return { ok: false, error: 'A valid project URL is required.' }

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
      recordActivity(
        'Admin Edit',
        title,
        `Updated project metadata (${draft.status} · ${draft.version || 'v1.0.0'})`,
      )
      pushToast({
        title: 'Project updated',
        description: `Saved changes to ${title}.`,
        tone: 'success',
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
      if (target) {
        recordActivity(
          'Admin Delete',
          target.title,
          'Removed project from the Lornet directory',
        )
        pushToast({
          title: 'Project deleted',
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
      if (!isSuperAdmin) {
        return {
          ok: false,
          error: `Only the Super Admin (${SUPER_ADMIN_EMAIL}) can grant admin access.`,
        }
      }
      const email = normalizeEmail(rawEmail)
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return { ok: false, error: 'Enter a valid email address.' }
      }
      if (isSuperAdminEmail(email)) {
        return {
          ok: false,
          error: 'This email is already the permanent Super Admin owner.',
        }
      }
      if (admins.some((entry) => normalizeEmail(entry.email) === email)) {
        return { ok: false, error: 'This email already has Admin access.' }
      }

      const nowIso = new Date().toISOString()
      const newEntry: AdminGrant = {
        id: `adm_${Date.now().toString(36)}`,
        email,
        label: label?.trim() || 'Delegated Admin',
        grantedBy: SUPER_ADMIN_EMAIL,
        grantedAt: nowIso,
        lastActiveAt: nowIso,
        role: 'admin',
      }
      setAdmins((prev) => {
        const next = [...prev, newEntry]
        saveAdminGrants(next)
        return next
      })
      recordActivity(
        'Role Granted',
        'Admin Roles',
        `Granted Admin access to ${email}`,
      )
      pushToast({
        title: 'Admin access granted',
        description: `${email} can now manage Lornet projects.`,
        tone: 'success',
      })
      return { ok: true }
    },
    [admins, isSuperAdmin, pushToast, recordActivity],
  )

  const revokeAdmin = useCallback(
    (rawEmail: string): ActionResult => {
      if (!isSuperAdmin) {
        return {
          ok: false,
          error: `Only the Super Admin (${SUPER_ADMIN_EMAIL}) can revoke admin access.`,
        }
      }
      const email = normalizeEmail(rawEmail)
      if (isSuperAdminEmail(email)) {
        return {
          ok: false,
          error: 'The Super Admin owner account cannot be modified or removed.',
        }
      }
      setAdmins((prev) => {
        const next = prev.filter((entry) => normalizeEmail(entry.email) !== email)
        saveAdminGrants(next)
        return next
      })
      recordActivity(
        'Role Revoked',
        'Admin Roles',
        `Revoked Admin access from ${email}`,
      )
      pushToast({
        title: 'Admin access revoked',
        description: `${email} was downgraded to standard member.`,
        tone: 'warning',
      })
      return { ok: true }
    },
    [isSuperAdmin, pushToast, recordActivity],
  )

  const value = useMemo<LornetContextValue>(
    () => ({
      projects,
      admins,
      activityLog,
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
      isSuperAdmin,
      signIn,
      signOut,
      toggleBookmark,
      createProject,
      updateProject,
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
      isSuperAdmin,
      signIn,
      signOut,
      toggleBookmark,
      createProject,
      updateProject,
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
