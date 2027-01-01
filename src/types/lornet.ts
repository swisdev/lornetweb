export type UserRole = 'super_admin' | 'admin' | 'member' | 'guest'

export type ProjectStatus = 'Live' | 'Beta' | 'Maintenance' | 'Archived'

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
  uptime: string
  monthlyVisits: number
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
  role: 'super_admin' | 'admin'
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

export interface TrafficDataPoint {
  label: string
  visitors: number
  sessions: number
  pageViews: number
}

export interface ReferralSource {
  source: string
  visitors: number
  share: number
  color: string
}

export interface ToastItem {
  id: string
  title: string
  description?: string
  tone: 'neutral' | 'success' | 'warning' | 'danger'
}

export type AppView = 'hub' | 'admin'

export type AdminTab = 'overview' | 'projects' | 'roles' | 'activity'
