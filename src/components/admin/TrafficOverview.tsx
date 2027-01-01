import { motion } from 'framer-motion'
import {
  Activity,
  ArrowUpRight,
  Clock3,
  Globe2,
  Plus,
  Radio,
  RefreshCw,
  Users,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useLornet } from '../../context/LornetContext'
import { formatDuration, formatRelativeTime } from '../../lib/format'
import { calculateOverallUptime } from '../../services/lornetService'
import { AnimatedNumber, GlassCard } from '../GlassPrimitives'
import { WebsiteFormModal } from '../WebsiteFormModal'

type RangeKey = '24h' | '7d' | '30d'

const REFERRAL_COLORS = ['#a5b4fc', '#38bdf8', '#34d399', '#e2e8f0', '#fbbf24']

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{
    name?: string
    value?: number
    color?: string
  }>
  label?: string
}

function GlassChartTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-modal rounded-xl px-3.5 py-2.5 text-xs">
      {label && (
        <p className="mb-1.5 font-mono text-[11px] font-medium text-slate-300">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color ?? '#a5b4fc' }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-white tabular-nums">
              {Number(entry.value ?? 0).toLocaleString('en-US')}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function TrafficOverview() {
  const {
    projects,
    pingMap,
    isPingingAll,
    pingAllProjects,
    activityLog,
    setAdminTab,
    createProject,
  } = useLornet()
  const [range, setRange] = useState<RangeKey>('7d')
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [nowMs, setNowMs] = useState<number>(() => Date.now())

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [])

  const uptimeSummary = useMemo(
    () => calculateOverallUptime(projects, pingMap),
    [projects, pingMap],
  )

  // Compute all traffic metrics accurately from recorded events
  const stats = useMemo(() => {
    const now = nowMs
    const windowMs =
      range === '24h'
        ? 86_400_000
        : range === '7d'
          ? 7 * 86_400_000
          : 30 * 86_400_000

    const inRange = activityLog.filter(
      (entry) => now - new Date(entry.timestamp).getTime() <= windowMs,
    )

    const uniqueVisitors = new Set(inRange.map((e) => e.userIdentifier)).size
    const activeRecentSessions = new Set(
      activityLog
        .filter((e) => now - new Date(e.timestamp).getTime() <= 15 * 60_000)
        .map((e) => e.userIdentifier),
    ).size
    const viewsAndLaunches = inRange.filter(
      (e) => e.action === 'Page View' || e.action === 'Project Launch',
    ).length
    const avgDuration =
      inRange.length > 0
        ? inRange.reduce((sum, e) => sum + e.sessionDurationSec, 0) /
          inRange.length
        : 0

    // Bucket time series accurately
    const buckets: { label: string; start: number; end: number }[] = []
    if (range === '24h') {
      for (let i = 7; i >= 0; i--) {
        const end = now - i * 3 * 3_600_000
        const start = end - 3 * 3_600_000
        const d = new Date(end)
        buckets.push({
          label: `${String(d.getHours()).padStart(2, '0')}:00`,
          start,
          end,
        })
      }
    } else if (range === '7d') {
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      for (let i = 6; i >= 0; i--) {
        const endDate = new Date(now - i * 86_400_000)
        endDate.setHours(23, 59, 59, 999)
        const start = endDate.getTime() - 86_400_000 + 1
        buckets.push({
          label: days[endDate.getDay()],
          start,
          end: endDate.getTime(),
        })
      }
    } else {
      for (let i = 3; i >= 0; i--) {
        const end = now - i * 7 * 86_400_000
        const start = end - 7 * 86_400_000
        buckets.push({ label: `Wk ${4 - i}`, start, end })
      }
    }

    const series = buckets.map((bucket) => {
      const slice = inRange.filter((e) => {
        const t = new Date(e.timestamp).getTime()
        return t >= bucket.start && t <= bucket.end
      })
      return {
        label: bucket.label,
        events: slice.length,
        visitors: new Set(slice.map((e) => e.userIdentifier)).size,
      }
    })

    // Group real referrers
    const refCounts = new Map<string, number>()
    for (const entry of inRange) {
      const key = entry.referrer || 'Direct'
      refCounts.set(key, (refCounts.get(key) ?? 0) + 1)
    }
    const totalRefs = inRange.length || 1
    const referrals = Array.from(refCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([source, count], idx) => ({
        source,
        count,
        share: Math.round((count / totalRefs) * 100),
        color: REFERRAL_COLORS[idx % REFERRAL_COLORS.length],
      }))

    return {
      uniqueVisitors,
      activeRecentSessions,
      viewsAndLaunches,
      avgDuration,
      series,
      referrals,
      eventCount: inRange.length,
    }
  }, [activityLog, range, nowMs])

  const topProjects = useMemo(() => {
    return [...projects]
      .sort((a, b) => b.visits - a.visits)
      .slice(0, 6)
      .map((p) => ({
        name: p.title.length > 14 ? `${p.title.slice(0, 13)}…` : p.title,
        fullName: p.title,
        visits: p.visits,
      }))
  }, [projects])

  const uptimePct =
    uptimeSummary.historicalUptimePct ?? uptimeSummary.currentOnlinePct

  const kpis = [
    {
      label: `Unique Visitors (${range})`,
      value: stats.uniqueVisitors,
      badge: `${stats.eventCount} events`,
      icon: Users,
      accent: 'text-indigo-200',
    },
    {
      label: 'Active Sessions (15m)',
      value: stats.activeRecentSessions,
      badge: `${uptimeSummary.upCount}/${uptimeSummary.monitoredCount} up`,
      icon: Radio,
      accent: 'text-emerald-300',
    },
    {
      label: `Views & Launches (${range})`,
      value: stats.viewsAndLaunches,
      badge: 'Recorded',
      icon: Globe2,
      accent: 'text-sky-200',
    },
    {
      label: 'Measured Uptime',
      value: uptimePct,
      badge:
        uptimeSummary.checkedCount > 0
          ? `${uptimeSummary.downCount} down`
          : 'Pending',
      icon: Clock3,
      accent: uptimeSummary.downCount > 0 ? 'text-rose-300' : 'text-emerald-200',
    },
  ]

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
            Traffic & Status Overview
          </h2>
          <p className="mt-0.5 text-sm text-slate-400">
            Live metrics calculated directly from recorded visits and automated ping checks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="glass-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Website
          </button>

          <button
            type="button"
            onClick={() => void pingAllProjects(true)}
            disabled={isPingingAll || projects.length === 0}
            className="glass-btn-secondary inline-flex cursor-pointer items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isPingingAll ? 'animate-spin' : ''}`}
            />
            {isPingingAll ? 'Pinging…' : 'Ping All Websites'}
          </button>

          <div className="flex items-center rounded-xl border border-white/10 bg-black/25 p-1">
            {(['24h', '7d', '30d'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                className={`relative cursor-pointer rounded-lg px-3 py-1 font-mono text-[11px] font-medium transition ${
                  range === key ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {range === key && (
                  <motion.span
                    layoutId="traffic-range-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-lg border border-white/14 bg-white/10"
                  />
                )}
                <span className="relative z-10">{key}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon
          return (
            <GlassCard key={kpi.label} className="p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-400">
                  {kpi.label}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04]">
                  <Icon className={`h-4 w-4 ${kpi.accent}`} />
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span className="font-mono text-2xl font-semibold tracking-tight text-white">
                  {kpi.value === null ? (
                    '—'
                  ) : kpi.label === 'Measured Uptime' ? (
                    <AnimatedNumber
                      value={kpi.value}
                      decimals={kpi.value % 1 === 0 ? 0 : 2}
                      suffix="%"
                    />
                  ) : (
                    <AnimatedNumber value={kpi.value} />
                  )}
                </span>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-medium text-slate-300">
                  {kpi.badge}
                </span>
              </div>
            </GlassCard>
          )
        })}
      </div>

      {/* Primary Area Chart + Referral Breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <GlassCard className="p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Activity & Visitors Over Time
              </h3>
              <p className="text-xs text-slate-400">
                Average session duration:{' '}
                <span className="font-mono text-slate-200">
                  {stats.avgDuration > 0 ? formatDuration(stats.avgDuration) : '—'}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-indigo-300" />
                Events
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sky-300" />
                Visitors
              </span>
            </div>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={stats.series}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="gradEvents" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a5b4fc" stopOpacity={0.34} />
                    <stop offset="100%" stopColor="#a5b4fc" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="gradVisitors" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.24} />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="rgba(255,255,255,0.06)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<GlassChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="visitors"
                  name="Visitors"
                  stroke="#38bdf8"
                  strokeWidth={1.8}
                  fill="url(#gradVisitors)"
                />
                <Area
                  type="monotone"
                  dataKey="events"
                  name="Events"
                  stroke="#a5b4fc"
                  strokeWidth={2.2}
                  fill="url(#gradEvents)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col p-5">
          <h3 className="font-display text-base font-semibold text-white">
            Referral Sources
          </h3>
          <p className="text-xs text-slate-400">
            Actual document referrers logged in {range}
          </p>

          {stats.referrals.length > 0 ? (
            <>
              <div className="mx-auto mt-3 h-[155px] w-full max-w-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.referrals}
                      dataKey="count"
                      nameKey="source"
                      innerRadius={48}
                      outerRadius={70}
                      paddingAngle={3}
                      stroke="rgba(7,10,16,0.7)"
                      strokeWidth={2}
                    >
                      {stats.referrals.map((entry) => (
                        <Cell key={entry.source} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<GlassChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-2 space-y-2">
                {stats.referrals.map((ref) => (
                  <div
                    key={ref.source}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="flex items-center gap-2 text-slate-300">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: ref.color }}
                      />
                      {ref.source}
                    </span>
                    <span className="font-mono text-slate-200 tabular-nums">
                      {ref.share}%
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center py-10 text-center text-xs text-slate-500">
              No referral data recorded yet.
            </div>
          )}
        </GlassCard>
      </div>

      {/* Top Websites Bar Chart + Recent Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <GlassCard className="p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Top-Launched Websites
              </h3>
              <p className="text-xs text-slate-400">
                Actual launches clicked from the Lornet hub
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAdminTab('projects')}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-indigo-200 transition hover:text-white"
            >
              Manage
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topProjects}
                margin={{ top: 6, right: 6, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="rgba(255,255,255,0.06)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  content={<GlassChartTooltip />}
                />
                <Bar
                  dataKey="visits"
                  name="Launches"
                  radius={[8, 8, 2, 2]}
                  maxBarSize={42}
                >
                  {topProjects.map((entry, i) => (
                    <Cell
                      key={entry.fullName}
                      fill={
                        i === 0
                          ? '#a5b4fc'
                          : i === 1
                            ? '#7dd3fc'
                            : 'rgba(148, 163, 184, 0.42)'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-sky-300" />
              <h3 className="font-display text-base font-semibold text-white">
                Recent Activity
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setAdminTab('activity')}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-indigo-200 transition hover:text-white"
            >
              View All
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 space-y-2.5">
            {activityLog.length > 0 ? (
              activityLog.slice(0, 5).map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5 transition hover:bg-white/[0.045]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[11px] font-medium text-slate-100">
                      {entry.userIdentifier}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-slate-500">
                      {formatRelativeTime(entry.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-slate-400">
                    <span className="text-slate-200">{entry.action}</span> ·{' '}
                    {entry.pageOrProject}
                  </p>
                </div>
              ))
            ) : (
              <div className="flex h-full items-center justify-center py-8 text-xs text-slate-500">
                No activity logged yet.
              </div>
            )}
          </div>
        </GlassCard>
      </div>

      <WebsiteFormModal
        open={addModalOpen}
        editing={null}
        onClose={() => setAddModalOpen(false)}
        onSubmit={createProject}
      />
    </div>
  )
}
