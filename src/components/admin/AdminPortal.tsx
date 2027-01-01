import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  ArrowLeft,
  BarChart3,
  FolderKanban,
  Lock,
  ShieldCheck,
  Users2,
} from 'lucide-react'
import { useLornet } from '../../context/LornetContext'
import type { AdminTab } from '../../types/lornet'
import { RoleBadge } from '../GlassPrimitives'
import { ActivityLogView } from './ActivityLogView'
import { AdminRolesManager } from './AdminRolesManager'
import { ProjectsManager } from './ProjectsManager'
import { TrafficOverview } from './TrafficOverview'

export function AdminPortal() {
  const {
    session,
    isSuperAdmin,
    adminTab,
    setAdminTab,
    setView,
    projects,
    admins,
    activityLog,
  } = useLornet()

  const navItems: {
    id: AdminTab
    label: string
    icon: typeof BarChart3
    badge?: string | number
    locked?: boolean
  }[] = [
    {
      id: 'overview',
      label: 'Traffic Scanner',
      icon: BarChart3,
    },
    {
      id: 'projects',
      label: 'Projects CRUD',
      icon: FolderKanban,
      badge: projects.length,
    },
    {
      id: 'activity',
      label: 'Activity Log',
      icon: Activity,
      badge: activityLog.length,
    },
    {
      id: 'roles',
      label: 'Admin Roles',
      icon: Users2,
      badge: isSuperAdmin ? admins.length : undefined,
      locked: !isSuperAdmin,
    },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="px-4 pt-6 pb-12 sm:px-6"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Sidebar */}
        <aside className="glass-panel flex flex-col rounded-2xl p-4 lg:sticky lg:top-24 lg:h-[calc(100vh-7.5rem)]">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3.5">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-indigo-300/25 bg-indigo-400/15 text-indigo-200">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <p className="font-display text-sm font-bold text-white">
                  Admin Portal
                </p>
                <p className="font-mono text-[10px] text-slate-400">
                  RBAC Protected
                </p>
              </div>
            </div>
          </div>

          <nav className="mt-4 flex flex-row gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon
              const active = adminTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.locked) return
                    setAdminTab(item.id)
                  }}
                  title={
                    item.locked
                      ? 'Restricted to Super Admin owner account'
                      : undefined
                  }
                  className={`relative flex shrink-0 items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[13px] font-medium transition ${
                    item.locked
                      ? 'cursor-not-allowed text-slate-500 opacity-75'
                      : active
                        ? 'cursor-pointer text-white'
                        : 'cursor-pointer text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                  }`}
                >
                  {active && !item.locked && (
                    <motion.span
                      layoutId="admin-sidebar-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      className="absolute inset-0 rounded-xl border border-white/14 bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 ${active ? 'text-indigo-200' : ''}`}
                    />
                    {item.label}
                  </span>
                  <span className="relative z-10">
                    {item.locked ? (
                      <Lock className="h-3.5 w-3.5 text-slate-500" />
                    ) : item.badge !== undefined ? (
                      <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-slate-300 tabular-nums">
                        {item.badge}
                      </span>
                    ) : null}
                  </span>
                </button>
              )
            })}
          </nav>

          {/* Operator identity footer */}
          <div className="mt-4 border-t border-white/[0.08] pt-4 lg:mt-auto">
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
              <p className="truncate font-mono text-[11px] font-medium text-slate-100">
                {session.email}
              </p>
              <div className="mt-2">
                <RoleBadge role={session.role} />
              </div>
            </div>
            <button
              type="button"
              onClick={() => setView('hub')}
              className="glass-btn-secondary mt-2.5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Public Hub
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={adminTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              {adminTab === 'overview' && <TrafficOverview />}
              {adminTab === 'projects' && <ProjectsManager />}
              {adminTab === 'activity' && <ActivityLogView />}
              {adminTab === 'roles' && <AdminRolesManager />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </motion.div>
  )
}
