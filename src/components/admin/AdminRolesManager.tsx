import { Lock, Mail, ShieldCheck, Trash2, UserPlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useLornet } from '../../context/LornetContext'
import { OWNER_EMAIL, isOwnerEmail } from '../../lib/constants'
import { formatRelativeTime } from '../../lib/format'
import type { AdminGrant } from '../../types/lornet'
import { ConfirmModal, GlassCard, RoleBadge } from '../GlassPrimitives'

export function AdminRolesManager() {
  const { admins, isOwner, grantAdmin, revokeAdmin } = useLornet()

  const [email, setEmail] = useState('')
  const [label, setLabel] = useState('')
  const [error, setError] = useState('')
  const [pendingRevoke, setPendingRevoke] = useState<AdminGrant | null>(null)

  if (!isOwner) {
    return (
      <GlassCard className="flex flex-col items-center p-12 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-300/25 bg-amber-400/10 text-amber-200">
          <Lock className="h-5 w-5" />
        </div>
        <h3 className="font-display mt-4 text-lg font-bold text-white">
          Owner Access Required
        </h3>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-300">
          Only the primary Owner account can grant or revoke Admin access.
        </p>
      </GlassCard>
    )
  }

  const handleGrant = (e: FormEvent) => {
    e.preventDefault()
    const res = grantAdmin(email, label)
    if (!res.ok) {
      setError(res.error ?? 'Could not grant admin role.')
      return
    }
    setEmail('')
    setLabel('')
    setError('')
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
          Admin Access
        </h2>
        <p className="mt-0.5 text-sm text-slate-400">
          Manage which email addresses can add, edit, or delete websites in Lornet.
        </p>
      </div>

      {/* Owner protection banner */}
      <div className="glass-panel flex flex-col items-start justify-between gap-3 rounded-2xl border-indigo-300/20 px-5 py-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-300/30 bg-indigo-400/15 text-indigo-200">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">
              Protected Owner Account
            </p>
            <p className="mt-0.5 text-xs text-slate-300">
              <span className="font-mono text-indigo-100">{OWNER_EMAIL}</span> is
              permanently locked as the Owner and cannot be modified or removed.
            </p>
          </div>
        </div>
        <RoleBadge role="owner" />
      </div>

      {/* Grant new admin form */}
      <GlassCard className="p-5">
        <h3 className="font-display text-base font-semibold text-white">
          Grant Admin Access
        </h3>
        <p className="mt-0.5 text-xs text-slate-400">
          Admins can manage websites and view traffic logs, but cannot edit admin permissions.
        </p>

        <form
          onSubmit={handleGrant}
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12"
        >
          <div className="relative sm:col-span-5">
            <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (error) setError('')
              }}
              placeholder="collaborator@domain.com"
              className="glass-input h-10 w-full rounded-xl pr-3.5 pl-10 text-sm text-white placeholder:text-slate-500"
            />
          </div>

          <div className="sm:col-span-4">
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Label (optional)"
              className="glass-input h-10 w-full rounded-xl px-3.5 text-sm text-white placeholder:text-slate-500"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              className="glass-btn-primary inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-semibold"
            >
              <UserPlus className="h-4 w-4" />
              Grant Admin
            </button>
          </div>
        </form>

        {error && (
          <p className="mt-3 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {error}
          </p>
        )}
      </GlassCard>

      {/* Roster */}
      <div className="glass-panel overflow-hidden rounded-2xl">
        <div className="border-b border-white/[0.08] px-5 py-3.5">
          <p className="font-mono text-[11px] font-medium tracking-wider text-slate-400 uppercase">
            Authorized Accounts ({admins.length})
          </p>
        </div>

        <div className="divide-y divide-white/[0.06]">
          {admins.map((entry) => {
            const owner = isOwnerEmail(entry.email)
            return (
              <div
                key={entry.id}
                className="flex flex-col justify-between gap-3 px-5 py-4 transition hover:bg-white/[0.025] sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-mono text-sm font-medium text-white">
                      {entry.email}
                    </span>
                    <RoleBadge role={entry.role} />
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {entry.label} · Active {formatRelativeTime(entry.lastActiveAt)}
                  </p>
                </div>

                <div className="shrink-0">
                  {owner ? (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 font-mono text-[11px] text-slate-400">
                      <Lock className="h-3 w-3" />
                      Protected
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPendingRevoke(entry)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 transition hover:border-rose-400/45 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Revoke Access
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(pendingRevoke)}
        title="Revoke Admin Access?"
        description={`${pendingRevoke?.email ?? ''} will immediately lose Admin Panel access and revert to a standard member account.`}
        confirmLabel="Revoke Access"
        tone="warning"
        onCancel={() => setPendingRevoke(null)}
        onConfirm={() => {
          if (pendingRevoke) {
            revokeAdmin(pendingRevoke.email)
          }
          setPendingRevoke(null)
        }}
      />
    </div>
  )
}
