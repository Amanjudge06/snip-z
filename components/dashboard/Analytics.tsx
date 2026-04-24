'use client'
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell,
} from 'recharts'

interface VideoRow {
  id: string
  pipeline_status: string
  created_at: string
}

interface AnalyticsProps {
  videos: VideoRow[]
}

const STATUS_COLORS: Record<string, string> = {
  done: '#10B981',
  failed: '#EF4444',
  rendering: '#F59E0B',
  uploading: '#34D399',
  researching: '#06B6D4',
  scripting: '#8B5CF6',
  voicing: '#EC4899',
  thumbnailing: '#A78BFA',
  pending: '#6B7280',
}

function buildDailyTrend(videos: VideoRow[]) {
  const map: Record<string, number> = {}
  videos
    .filter(v => v.pipeline_status === 'done')
    .forEach(v => {
      const day = new Date(v.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      map[day] = (map[day] ?? 0) + 1
    })
  // Last 7 days
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  })
  return days.map(day => ({ day, videos: map[day] ?? 0 }))
}

function buildStatusBreakdown(videos: VideoRow[]) {
  const map: Record<string, number> = {}
  videos.forEach(v => { map[v.pipeline_status] = (map[v.pipeline_status] ?? 0) + 1 })
  return Object.entries(map).map(([status, count]) => ({ status, count }))
}

const customTooltipStyle = {
  background: 'rgba(13,13,20,0.96)',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: '10px',
  color: '#F8F8FF',
  fontSize: '12px',
  boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
}

export default function Analytics({ videos }: AnalyticsProps) {
  if (videos.length === 0) return null

  const trend = buildDailyTrend(videos)
  const breakdown = buildStatusBreakdown(videos)
  const totalDone = videos.filter(v => v.pipeline_status === 'done').length
  const successRate = videos.length > 0 ? Math.round((totalDone / videos.length) * 100) : 0

  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
        Analytics
      </p>

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total Generated', value: videos.length },
          { label: 'Published', value: totalDone },
          { label: 'Success Rate', value: `${successRate}%` },
        ].map(stat => (
          <div key={stat.label} className="glass p-3.5 text-center rounded-2xl">
            <p className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>{stat.value}</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Daily output trend */}
      <div className="glass p-4 rounded-2xl">
        <p className="text-xs font-semibold mb-3" style={{ color: 'var(--text-muted)' }}>Videos published — last 7 days</p>
        <ResponsiveContainer width="100%" height={80}>
          <AreaChart data={trend} margin={{ top: 0, right: 0, left: -30, bottom: 0 }}>
            <defs>
              <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="day" tick={{ fill: 'rgba(248,248,255,0.3)', fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis allowDecimals={false} tick={{ fill: 'rgba(248,248,255,0.3)', fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={customTooltipStyle} cursor={{ stroke: 'rgba(139,92,246,0.3)' }} />
            <Area type="monotone" dataKey="videos" stroke="#8B5CF6" strokeWidth={2} fill="url(#areaGrad)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Status breakdown */}
      {breakdown.length > 1 && (
        <div className="glass p-4 rounded-2xl">
          <p className="text-xs font-semibold mb-3" style={{ color: 'var(--text-muted)' }}>Pipeline breakdown</p>
          <ResponsiveContainer width="100%" height={60}>
            <BarChart data={breakdown} margin={{ top: 0, right: 0, left: -30, bottom: 0 }}>
              <XAxis dataKey="status" tick={{ fill: 'rgba(248,248,255,0.3)', fontSize: 9 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: 'rgba(248,248,255,0.3)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={customTooltipStyle} />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {breakdown.map((entry) => (
                  <Cell key={entry.status} fill={STATUS_COLORS[entry.status] ?? '#6B7280'} fillOpacity={0.8} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
