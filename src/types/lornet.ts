export type UserRole = 'owner' | 'admin' | 'member' | 'guest'

export type ProjectStatus =
  | 'Up'
  | 'Down'
  | 'Maintenance'
  | 'Beta'
  | 'Live'
  | 'Archived'

export type PingState = 'idle' | 'checking' | 'up' | 'down'

export interface PingCheckRecord {
  at: string
  ok: boolean
  ms: number | null
}

export interface ProjectPingInfo {
  state: PingState
  label: string
  lastCheckedAt: string | null
  responseTimeMs: number | null
  history: PingCheckRecord[]
}

export type ProjectCategory =
  | 'Web Apps'
  | 'Developer Tools'
  | 'Design Systems'
  | 'Experiments'
  | 'AI & Data'

export type AccentTheme = 'indigo' | 'cyan' | 'pearl' | 'slate' | 'emerald' | 'amber'

export interface Project {
  id: string
  slug: string
  title: string
  url: string
  description: string
  category: ProjectCategory
  status: ProjectStatus
  tags: string[]
  accent: AccentTheme
  featured?: boolean
  version: string
  visits: number
  createdAt: string
  updatedAt: string
}

export interface ProjectDraft {
  title: string
  url: string
  description: string
  category: ProjectCategory
  status: ProjectStatus
  tags: string[]
  accent: AccentTheme
  featured: boolean
  version: string
}

export interface UserSession {
  id: string
  email: string | null
  displayName: string
  role: UserRole
  isAuthenticated: boolean
  signedInAt: string
  sessionId: string
  avatarInitials: string
}

export interface AdminGrant {
  id: string
  email: string
  label: string
  grantedBy: string
  grantedAt: string
  lastActiveAt: string
  role: 'owner' | 'admin'
}

export type ActivityActionType =
  | 'Page View'
  | 'Project Launch'
  | 'Search'
  | 'Filter'
  | 'Bookmark'
  | 'Sign In'
  | 'Sign Out'
  | 'Admin Create'
  | 'Admin Edit'
  | 'Admin Delete'
  | 'Role Granted'
  | 'Role Revoked'
  | 'Ping Check'

export interface ActivityLogEntry {
  id: string
  userIdentifier: string
  isGuest: boolean
  accountStatus: UserRole
  timestamp: string
  pageOrProject: string
  action: ActivityActionType
  details: string
  sessionDurationSec: number
  referrer: string
  device: 'Desktop' | 'Mobile' | 'Tablet'
}

export interface ToastItem {
  id: string
  title: string
  description?: string
  tone: 'neutral' | 'success' | 'warning' | 'danger'
}

export type AppView = 'hub' | 'admin'

export type AdminTab = 'overview' | 'projects' | 'roles' | 'activity'
