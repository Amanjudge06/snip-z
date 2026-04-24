'use client'
import { Loader2, CheckCircle2, XCircle, Circle } from 'lucide-react'

type Status = 'idle' | 'loading' | 'done' | 'error'

const statusConfig: Record<Status, { color: string; borderColor: string; badgeBg: string; badgeColor: string; label: string }> = {
  idle:    { color: 'var(--text-muted)',    borderColor: 'var(--border)',                    badgeBg: 'rgba(255,255,255,0.04)', badgeColor: 'var(--text-muted)',  label: 'Waiting'  },
  loading: { color: '#60A5FA',              borderColor: 'rgba(96,165,250,0.4)',              badgeBg: 'rgba(96,165,250,0.1)',   badgeColor: '#93C5FD',            label: 'Running…' },
  done:    { color: '#34D399',              borderColor: 'rgba(52,211,153,0.35)',             badgeBg: 'rgba(52,211,153,0.1)',   badgeColor: '#6EE7B7',            label: 'Done'     },
  error:   { color: '#F87171',              borderColor: 'rgba(248,113,113,0.35)',            badgeBg: 'rgba(248,113,113,0.1)', badgeColor: '#FCA5A5',            label: 'Failed'   },
}

const StatusIcon = ({ status }: { status: Status }) => {
  if (status === 'loading') return <Loader2 size={15} className="animate-spin" style={{ color: statusConfig.loading.color }} />
  if (status === 'done')    return <CheckCircle2 size={15} style={{ color: statusConfig.done.color }} />
  if (status === 'error')   return <XCircle size={15} style={{ color: statusConfig.error.color }} />
  return <Circle size={15} style={{ color: statusConfig.idle.color }} />
}

interface StepCardProps {
  number: number
  title: string
  status: Status
  children?: React.ReactNode
}

export default function StepCard({ number, title, status, children }: StepCardProps) {
  const cfg = statusConfig[status]
  return (
    <div className="rounded-2xl p-5 transition-all duration-300"
      style={{ background: 'var(--bg-card)', border: `1px solid ${cfg.borderColor}`, backdropFilter: 'blur(24px)' }}>
      <div className="flex items-center gap-3 mb-3">
        <StatusIcon status={status} />
        <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
          Step {number}
        </span>
        <h2 className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{title}</h2>
        <span className="ml-auto text-xs font-semibold px-2.5 py-0.5 rounded-full"
          style={{ background: cfg.badgeBg, color: cfg.badgeColor }}>
          {cfg.label}
        </span>
      </div>
      {children && <div className="mt-2">{children}</div>}
    </div>
  )
}
