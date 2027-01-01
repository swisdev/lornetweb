import { motion } from 'framer-motion'
import { ArrowDownRight, ArrowRight, Bookmark, Layers, Activity, Globe2 } from 'lucide-react'
import { useLornet } from '../context/LornetContext'
import { AnimatedNumber } from './GlassPrimitives'

export function Hero() {
  const { projects, bookmarks, setView, openAuthModal, session } = useLornet()

  const liveProjects = projects.filter((p) => p.status === 'Live').length
  const totalMonthlyVisits = projects.reduce((sum, p) => sum + p.monthlyVisits, 0)

  const stats = [
    {
      label: 'Hosted Projects',
      value: projects.length,
      icon: Layers,
      accent: 'text-indigo-200',
    },
    {
      label: 'Online Right Now',
      value: liveProjects,
      icon: Globe2,
      accent: 'text-emerald-200',
    },
    {
      label: 'Monthly Visits',
      value: totalMonthlyVisits / 1000,
      decimals: 1,
      suffix: 'K',
      icon: Activity,
      accent: 'text-sky-200',
    },
    {
      label: 'Your Bookmarks',
      value: bookmarks.length,
      icon: Bookmark,
      accent: 'text-slate-200',
    },
  ]

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.08, delayChildren: 0.04 },
    },
  }

  const item = {
    hidden: { opacity: 0, y: 18 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.58, ease: [0.22, 1, 0.36, 1] as const },
    },
  }

  return (
    <section className="relative px-4 pt-12 pb-10 sm:px-6 sm:pt-18 sm:pb-14">
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="mx-auto max-w-5xl text-center"
      >
        {/* Status pill */}
        <motion.div variants={item} className="flex justify-center">
          <span className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-slate-200">
            <span className="relative flex h-2 w-2">
              <span className="status-pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            All core Lornet deployments operational
            <span className="hidden font-mono text-[11px] text-slate-400 sm:inline">
              · 99.94% avg uptime
            </span>
          </span>
        </motion.div>

        {/* Headline */}
        <motion.h1
          variants={item}
          className="font-display mx-auto mt-6 max-w-4xl text-4xl font-bold tracking-[-0.035em] text-white sm:text-6xl lg:text-[66px] lg:leading-[1.06]"
        >
          Every web project,{' '}
          <span className="bg-gradient-to-r from-white via-indigo-200 to-sky-200 bg-clip-text text-transparent">
            one quiet surface.
          </span>
        </motion.h1>

        {/* Tagline */}
        <motion.p
          variants={item}
          className="mx-auto mt-5 max-w-2xl text-[15px] leading-relaxed text-slate-300 sm:text-lg"
        >
          Lornet is a central launchpad and living catalog for shipped web apps,
          developer utilities, and interface experiments — built to keep every
          deployment easy to find, inspect, and manage.
        </motion.p>

        {/* Actions */}
        <motion.div
          variants={item}
          className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <a
            href="#projects"
            className="glass-btn-primary group inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold sm:w-auto"
          >
            Explore Projects
            <ArrowDownRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
          </a>

          {session.isAuthenticated ? (
            <button
              type="button"
              onClick={() => setView('admin')}
              className="glass-btn-secondary group inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-medium sm:w-auto"
            >
              {session.role === 'member' ? 'Request Admin Access' : 'Open Admin Portal'}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('signup')}
              className="glass-btn-secondary group inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-medium sm:w-auto"
            >
              Create Account
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          )}
        </motion.div>

        {/* Subtle interactive metrics ribbon */}
        <motion.div
          variants={item}
          className="glass-panel mx-auto mt-12 grid max-w-4xl grid-cols-2 divide-x divide-y divide-white/[0.07] overflow-hidden rounded-2xl sm:mt-14 sm:grid-cols-4 sm:divide-y-0"
        >
          {stats.map((stat) => {
            const Icon = stat.icon
            return (
              <div
                key={stat.label}
                className="group flex flex-col items-center justify-center px-4 py-5 transition hover:bg-white/[0.03]"
              >
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
                  <Icon className={`h-3.5 w-3.5 ${stat.accent} opacity-85`} />
                  {stat.label}
                </div>
                <div className="font-mono mt-2 text-2xl font-semibold tracking-tight text-white sm:text-[26px]">
                  <AnimatedNumber
                    value={stat.value}
                    decimals={stat.decimals ?? 0}
                    suffix={stat.suffix ?? ''}
                  />
                </div>
              </div>
            )
          })}
        </motion.div>
      </motion.div>
    </section>
  )
}
