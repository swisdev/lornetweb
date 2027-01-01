import { Download, Monitor, Search, Smartphone, Tablet, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useLornet } from '../../context/LornetContext'
import { formatDuration, formatTimestamp } from '../../lib/format'
import type { ActivityActionType, UserRole } from '../../types/lornet'
import { RoleBadge } from '../GlassPrimitives'

export function ActivityLogView() {
  const { activityLog, pushToast } = useLornet()

  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all')
  const [actionFilter, setActionFilter] = useState<'all' | ActivityActionType>(
    'all',
  )

  const uniqueActions = useMemo(() => {
    return Array.from(new Set(activityLog.map((e) => e.action)))
  }, [activityLog])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return activityLog.filter((entry) => {
      if (roleFilter !== 'all' && entry.accountStatus !== roleFilter) {
        return false
      }
      if (actionFilter !== 'all' && entry.action !== actionFilter) {
        return false
      }
      if (!q) return true
      return (
        entry.userIdentifier.toLowerCase().includes(q) ||
        entry.pageOrProject.toLowerCase().includes(q) ||
        entry.action.toLowerCase().includes(q) ||
        entry.details.toLowerCase().includes(q) ||
        entry.referrer.toLowerCase().includes(q)
      )
    })
  }, [activityLog, query, roleFilter, actionFilter])

  const handleExportCsv = () => {
    const headers = [
      'Timestamp',
      'User / Session ID',
      'Account Status',
      'Action',
      'Page / Project',
      'Details',
      'Session Duration (s)',
      'Referrer',
      'Device',
    ]
    const escapeCell = (val: string | number) =>
      `"${String(val).replace(/"/g, '""')}"`

    const rows = filtered.map((e) =>
      [
        e.timestamp,
        e.userIdentifier,
        e.accountStatus,
        e.action,
        e.pageOrProject,
        e.details,
        e.sessionDurationSec,
        e.referrer,
        e.device,
      ]
        .map(escapeCell)
        .join(','),
    )

    const csv = [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `lornet-activity-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
    pushToast({
      title: 'Activity log exported',
      description: `${filtered.length} records saved as CSV.`,
      tone: 'success',
    })
  }

  const DeviceIcon = ({
    device,
  }: {
    device: 'Desktop' | 'Mobile' | 'Tablet'
  }) => {
    if (device === 'Mobile')
      return <Smartphone className="h-3.5 w-3.5 text-slate-400" />
    if (device === 'Tablet')
      return <Tablet className="h-3.5 w-3.5 text-slate-400" />
    return <Monitor className="h-3.5 w-3.5 text-slate-400" />
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
            User Activity Log
          </h2>
          <p className="mt-0.5 text-sm text-slate-400">
            Real session log of page views, launches, ping checks, and admin changes.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
          className="glass-btn-secondary inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-medium disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV ({filtered.length})
        </button>
      </div>

      {/* Filter bar */}
      <div className="glass-panel flex flex-col gap-3 rounded-2xl p-3.5 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search email, guest ID, website, or details..."
            className="glass-input h-10 w-full rounded-xl pr-9 pl-10 text-sm text-white placeholder:text-slate-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear filter"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
            aria-label="Filter by account status"
            className="glass-input h-10 rounded-xl px-3 text-xs font-medium text-slate-200"
          >
            <option value="all" className="bg-[#0c111d]">All Roles</option>
            <option value="owner" className="bg-[#0c111d]">Owner</option>
            <option value="admin" className="bg-[#0c111d]">Admin</option>
            <option value="member" className="bg-[#0c111d]">Member</option>
            <option value="guest" className="bg-[#0c111d]">Guest</option>
          </select>

          <select
            value={actionFilter}
            onChange={(e) =>
              setActionFilter(e.target.value as 'all' | ActivityActionType)
            }
            aria-label="Filter by action"
            className="glass-input h-10 rounded-xl px-3 text-xs font-medium text-slate-200"
          >
            <option value="all" className="bg-[#0c111d]">All Actions</option>
            {uniqueActions.map((act) => (
              <option key={act} value={act} className="bg-[#0c111d]">
                {act}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="glass-panel overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr className="border-b border-white/[0.08] bg-white/[0.02] font-mono text-[11px] font-medium tracking-wider text-slate-400 uppercase">
                <th className="px-5 py-3.5">User / Session</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">Action</th>
                <th className="px-4 py-3.5">Website / Page</th>
                <th className="px-4 py-3.5">Duration</th>
                <th className="px-4 py-3.5">Device</th>
                <th className="px-5 py-3.5 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs">
              {filtered.map((entry) => (
                <tr key={entry.id} className="transition hover:bg-white/[0.03]">
                  <td className="px-5 py-3.5">
                    <div className="font-mono font-medium text-slate-100">
                      {entry.userIdentifier}
                    </div>
                    <div className="mt-0.5 max-w-[240px] truncate text-[11px] text-slate-500">
                      {entry.referrer}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <RoleBadge role={entry.accountStatus} />
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-medium text-slate-200">
                      {entry.action}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-medium text-slate-200">
                      {entry.pageOrProject}
                    </div>
                    <div className="mt-0.5 max-w-[260px] truncate text-[11px] text-slate-400">
                      {entry.details}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-slate-300 tabular-nums">
                    {formatDuration(entry.sessionDurationSec)}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex items-center gap-1.5 text-slate-300">
                      <DeviceIcon device={entry.device} />
                      {entry.device}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-slate-400 tabular-nums">
                    {formatTimestamp(entry.timestamp)}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-sm text-slate-400"
                  >
                    No activity records match your current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
