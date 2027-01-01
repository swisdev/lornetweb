import { motion } from 'framer-motion'
import {
  Activity,
  ArrowUpRight,
  Clock3,
  Globe2,
  Radio,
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
import { REFERRAL_SOURCES, TRAFFIC_SERIES } from '../../data/seedData'
import { formatCompactNumber, formatRelativeTime } from '../../lib/format'
import { AnimatedNumber, GlassCard } from '../GlassPrimitives'

type RangeKey = '24h' | '7d' | '30d'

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
  const { projects, activityLog, setAdminTab } = useLornet()
  const [range, setRange] = useState<RangeKey>('7d')
  const [liveMode, setLiveMode] = useState(true)
  const [activeSessions, setActiveSessions] = useState(42)

  // Subtle live session jitter when liveMode is active
  useEffect(() => {
    if (!liveMode) return
    const timer = window.setInterval(() => {
      setActiveSessions((prev) => {
        const delta = Math.floor(Math.random() * 5) - 2
        return Math.min(78, Math.max(24, prev + delta))
      })
    }, 3600)
    return () => window.clearInterval(timer)
  }, [liveMode])

  const series = TRAFFIC_SERIES[range]

  const rangeTotals = useMemo(() => {
    const visitors = series.reduce((sum, d) => sum + d.visitors, 0)
    const sessions = series.reduce((sum, d) => sum + d.sessions, 0)
    const pageViews = series.reduce((sum, d) => sum + d.pageViews, 0)
    return { visitors, sessions, pageViews }
  }, [series])

  const topProjects = useMemo(() => {
    return [...projects]
      .sort((a, b) => b.monthlyVisits - a.monthlyVisits)
      .slice(0, 6)
      .map((p) => ({
        name: p.title.length > 14 ? `${p.title.slice(0, 13)}…` : p.title,
        fullName: p.title,
        visits: p.monthlyVisits,
      }))
  }, [projects])

  const kpis = [
    {
      label: `Unique Visitors (${range})`,
      value: rangeTotals.visitors,
      delta: '+18.4%',
      icon: Users,
      accent: 'text-indigo-200',
    },
    {
      label: 'Active Sessions',
      value: activeSessions,
      delta: liveMode ? 'Live' : 'Paused',
      icon: Radio,
      accent: 'text-emerald-300',
      live: true,
    },
    {
      label: `Total Page Views (${range})`,
      value: rangeTotals.pageViews,
      delta: '+12.1%',
      icon: Globe2,
      accent: 'text-sky-200',
    },
    {
      label: 'Avg. Session Duration',
      value: 4.3,
      decimals: 1,
      suffix: 'm',
      delta: '+0.4m',
      icon: Clock3,
      accent: 'text-amber-200',
    },
  ]

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
            Traffic Scanner
          </h2>
          <p className="mt-0.5 text-sm text-slate-400">
            Mock telemetry overview structured for direct backend analytics wiring.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLiveMode((prev) => !prev)}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
              liveMode
                ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200'
                : 'border-white/10 bg-white/[0.04] text-slate-400'
            }`}
          >
            <span className="relative flex h-2 w-2">
              {liveMode && (
                <span className="status-pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  liveMode ? 'bg-emerald-400' : 'bg-slate-500'
                }`}
              />
            </span>
            {liveMode ? 'Live Pulse On' : 'Pulse Paused'}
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
            <GlassCard key={kpi.label} sheen className="p-5">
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
                  <AnimatedNumber
                    value={kpi.value}
                    decimals={kpi.decimals ?? 0}
                    suffix={kpi.suffix ?? ''}
                  />
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium ${
                    kpi.live && liveMode
                      ? 'border-emerald-400/25 bg-emerald-400/12 text-emerald-200'
                      : 'border-white/10 bg-white/[0.04] text-slate-300'
                  }`}
                >
                  {kpi.delta}
                </span>
              </div>
            </GlassCard>
          )
        })}
      </div>

      {/* Primary Area Chart + Referral Breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <GlassCard sheen={false} className="p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Visitors & Sessions Over Time
              </h3>
              <p className="text-xs text-slate-400">
                Aggregated across Lornet hub and linked web properties
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-indigo-300" />
                Visitors
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sky-300" />
                Sessions
              </span>
            </div>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={series}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="gradVisitors" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a5b4fc" stopOpacity={0.34} />
                    <stop offset="100%" stopColor="#a5b4fc" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="gradSessions" x1="0" y1="0" x2="0" y2="1">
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
                  tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCompactNumber(Number(v))}
                />
                <Tooltip content={<GlassChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="sessions"
                  name="Sessions"
                  stroke="#38bdf8"
                  strokeWidth={1.8}
                  fill="url(#gradSessions)"
                />
                <Area
                  type="monotone"
                  dataKey="visitors"
                  name="Visitors"
                  stroke="#a5b4fc"
                  strokeWidth={2.2}
                  fill="url(#gradVisitors)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard sheen={false} className="flex flex-col p-5">
          <h3 className="font-display text-base font-semibold text-white">
            Referral Sources
          </h3>
          <p className="text-xs text-slate-400">
            How visitors discover Lornet projects
          </p>

          <div className="mx-auto mt-3 h-[155px] w-full max-w-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={REFERRAL_SOURCES}
                  dataKey="visitors"
                  nameKey="source"
                  innerRadius={48}
                  outerRadius={70}
                  paddingAngle={3}
                  stroke="rgba(7,10,16,0.7)"
                  strokeWidth={2}
                >
                  {REFERRAL_SOURCES.map((entry) => (
                    <Cell key={entry.source} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<GlassChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 space-y-2">
            {REFERRAL_SOURCES.map((ref) => (
              <div key={ref.source} className="flex items-center justify-between text-xs">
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
        </GlassCard>
      </div>

      {/* Top Projects Bar Chart + Recent Activity Stream */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <GlassCard sheen={false} className="p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Top-Visited Projects
              </h3>
              <p className="text-xs text-slate-400">Monthly visits per directory entry</p>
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
                  tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCompactNumber(Number(v))}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  content={<GlassChartTooltip />}
                />
                <Bar
                  dataKey="visits"
                  name="Monthly Visits"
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

        <GlassCard sheen={false} className="flex flex-col p-5 lg:col-span-2">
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
            {activityLog.slice(0, 5).map((entry) => (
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
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  )
}
