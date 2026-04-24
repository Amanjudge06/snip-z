'use client'
import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Sparkles, Play, Pause,
  ExternalLink, Clock, CheckCircle2,
  AlertCircle, Loader2, RefreshCw, Zap, TrendingUp,
  Rocket, Video, Calendar, Plus,
} from 'lucide-react'
import { getSupabase } from '@/lib/supabase'
import TiltCard from '@/components/TiltCard'
import Analytics from '@/components/dashboard/Analytics'

// ─── Types ────────────────────────────────────────────────────────────────────
interface Profile {
  id: string; full_name?: string; niche?: string
  heygen_avatar_id?: string; elevenlabs_voice_id?: string
  onboarding_complete?: boolean
}

interface Schedule {
  id: string; plan: string; videos_per_week: number
  run_days: string[]; run_time: string; timezone: string
  active: boolean; next_run: string | null; last_run: string | null
}

interface VideoRow {
  id: string; topic: string; pipeline_status: string
  video_url: string | null; youtube_url: string | null
  youtube_studio_url: string | null; thumbnail_url: string | null
  created_at: string; pipeline_error: string | null
}

const PLAN_META: Record<string, { label: string; color: string; icon: typeof Zap }> = {
  starter: { label: 'Starter · 3/week', color: '#06B6D4', icon: Zap },
  growth:  { label: 'Growth · 1/day',   color: '#8B5CF6', icon: TrendingUp },
  pro:     { label: 'Pro · 3/day',      color: '#EC4899', icon: Rocket },
}

const STATUS_META: Record<string, { label: string; color: string }> = {
  pending:      { label: 'Queued',        color: 'var(--text-muted)' },
  researching:  { label: 'Researching',   color: '#06B6D4' },
  scripting:    { label: 'Writing script', color: '#8B5CF6' },
  voicing:      { label: 'Voiceover',     color: '#EC4899' },
  rendering:    { label: 'Rendering',     color: '#F59E0B' },
  thumbnailing: { label: 'Thumbnail',     color: '#A78BFA' },
  uploading:    { label: 'Uploading',     color: '#34D399' },
  done:         { label: 'Published',     color: '#10B981' },
  failed:       { label: 'Failed',        color: '#EF4444' },
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function timeUntil(iso: string | null) {
  if (!iso) return '—'
  const diff = new Date(iso).getTime() - Date.now()
  if (diff <= 0) return 'soon'
  const h = Math.floor(diff / 3_600_000)
  const m = Math.floor((diff % 3_600_000) / 60_000)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

// ─── Pipeline steps indicator ─────────────────────────────────────────────────
const PIPELINE_ORDER = ['pending','researching','scripting','voicing','rendering','thumbnailing','uploading','done']

function PipelineBar({ status }: { status: string }) {
  const idx = PIPELINE_ORDER.indexOf(status)
  const progress = status === 'failed' ? 0 : Math.max(0, (idx / (PIPELINE_ORDER.length - 1)) * 100)
  return (
    <div className="mt-2">
      <div className="progress-bar">
        <div
          className="progress-fill"
          style={{
            width: `${progress}%`,
            background: status === 'failed' ? '#EF4444' : undefined,
            transition: 'width 0.8s ease',
          }}
        />
      </div>
    </div>
  )
}

// ─── Video card ───────────────────────────────────────────────────────────────
function VideoCard({ video, onRetry }: { video: VideoRow; onRetry?: () => void }) {
  const meta = STATUS_META[video.pipeline_status] ?? { label: video.pipeline_status, color: 'var(--text-muted)' }
  const isActive = !['done', 'failed', 'pending'].includes(video.pipeline_status)

  return (
    <TiltCard className="glass p-4 space-y-3" intensity={5} lightBorder={isActive}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
          {video.topic || 'Researching topic…'}
        </p>
        <span
          className="text-xs font-bold px-2.5 py-1 rounded-full flex-shrink-0 flex items-center gap-1.5"
          style={{ background: `${meta.color}15`, color: meta.color, border: `1px solid ${meta.color}30` }}
        >
          {isActive && <span className="w-1.5 h-1.5 rounded-full animate-ping" style={{ background: meta.color }} />}
          {meta.label}
        </span>
      </div>

      {isActive && <PipelineBar status={video.pipeline_status} />}

      {video.pipeline_status === 'failed' && (
        <div className="flex items-center justify-between gap-3">
          {video.pipeline_error && (
            <p className="text-xs text-red-400 flex items-center gap-1.5">
              <AlertCircle size={12} className="flex-shrink-0" />{video.pipeline_error}
            </p>
          )}
          {onRetry && (
            <button
              onClick={onRetry}
              className="text-xs px-3 py-1.5 rounded-lg flex-shrink-0 flex items-center gap-1.5 transition-all"
              style={{ background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.25)', color: '#C4B5FD' }}
            >
              <RefreshCw size={11} /> Retry
            </button>
          )}
        </div>
      )}

      {video.pipeline_status === 'done' && (
        <div className="flex gap-2">
          {video.youtube_url && (
            <a href={video.youtube_url} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-all"
              style={{ background: 'linear-gradient(135deg, #DC2626, #B91C1C)' }}>
              <Play size={12} /> Watch
            </a>
          )}
          {video.youtube_studio_url && (
            <a href={video.youtube_studio_url} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={{ border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
              <ExternalLink size={11} /> Studio
            </a>
          )}
        </div>
      )}

      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{formatDate(video.created_at)}</p>
    </TiltCard>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [videos, setVideos] = useState<VideoRow[]>([])
  const [loading, setLoading] = useState(true)
  const [toggling, setToggling] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [generateError, setGenerateError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const sb = getSupabase()
    const { data: { user } } = await sb.auth.getUser()
    if (!user) { router.push('/auth'); return }

    const [{ data: prof }, { data: sched }, { data: vids }] = await Promise.all([
      sb.from('profiles').select('*').eq('id', user.id).single(),
      sb.from('schedules').select('*').eq('user_id', user.id).single(),
      sb.from('videos').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20),
    ])

    setProfile(prof)
    setSchedule(sched)
    setVideos(vids ?? [])
    setLoading(false)
  }, [router])

  useEffect(() => { load() }, [load])

  // Live-refresh active videos every 15s + poll HeyGen for rendering videos
  useEffect(() => {
    const hasActive = videos.some(v => !['done','failed','pending'].includes(v.pipeline_status))
    if (!hasActive) return
    const t = setInterval(async () => {
      const hasRendering = videos.some(v => v.pipeline_status === 'rendering')
      if (hasRendering) {
        await fetch('/api/pipeline/poll', { method: 'POST' }).catch(() => {})
      }
      load()
    }, 15_000)
    return () => clearInterval(t)
  }, [videos, load])

  async function toggleAutomation() {
    if (!schedule) return
    setToggling(true)
    const sb = getSupabase()
    const { data } = await sb.from('schedules').update({ active: !schedule.active }).eq('id', schedule.id).select().single()
    if (data) setSchedule(data)
    setToggling(false)
  }

  async function generateVideo() {
    setGenerating(true); setGenerateError(null)
    try {
      const res = await fetch('/api/pipeline/run', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Failed to start pipeline')
      await load()
    } catch (e) {
      setGenerateError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setGenerating(false)
    }
  }

  const activeVideos = videos.filter(v => !['done','failed','pending'].includes(v.pipeline_status))
  const completedVideos = videos.filter(v => v.pipeline_status === 'done')
  const planMeta = PLAN_META[schedule?.plan ?? 'starter']

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-4">
        <div className="flex items-center justify-between mb-6">
          <div className="w-36 h-5 rounded shimmer" />
          <div className="w-32 h-9 rounded-xl shimmer" />
        </div>
        <div className="glass p-6 space-y-4">
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <div className="w-24 h-3 rounded shimmer" />
              <div className="w-40 h-5 rounded shimmer" />
            </div>
            <div className="w-24 h-9 rounded-xl shimmer" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[1,2,3].map(i => <div key={i} className="h-20 rounded-2xl shimmer" />)}
          </div>
          <div className="w-48 h-3 rounded shimmer" />
        </div>
        {[1,2,3].map(i => (
          <div key={i} className="glass p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="w-3/4 h-4 rounded shimmer" />
              <div className="w-20 h-6 rounded-full shimmer" />
            </div>
            <div className="w-full h-0.5 rounded shimmer" />
            <div className="w-24 h-3 rounded shimmer" />
          </div>
        ))}
      </div>
    )
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-8 space-y-4">

      {/* Page header row */}
      <div className="flex items-center justify-between mb-2">
        <div>
          <h1 className="text-lg font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {profile?.full_name ? `Hey, ${profile.full_name.split(' ')[0]}` : 'Dashboard'}
          </h1>
          {profile?.niche && (
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{profile.niche}</p>
          )}
        </div>
        <button
          onClick={generateVideo}
          disabled={generating}
          className="btn-primary flex items-center gap-1.5 px-4 py-2 text-sm"
        >
          {generating
            ? <><Loader2 size={13} className="animate-spin" /><span>Generating…</span></>
            : <><Plus size={13} /><span>Generate video</span></>}
        </button>
      </div>

      {/* Generate error */}
      {generateError && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
          className="glass p-4 flex items-center gap-3"
          style={{ border: '1px solid rgba(239,68,68,0.25)', background: 'rgba(239,68,68,0.04)' }}>
          <AlertCircle size={15} className="flex-shrink-0 text-red-400" />
          <p className="text-sm text-red-400">{generateError}</p>
          <button onClick={() => setGenerateError(null)} className="ml-auto text-xs" style={{ color: 'var(--text-muted)' }}>Dismiss</button>
        </motion.div>
      )}

      {/* No schedule yet */}
      {!schedule && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="glass p-5 flex items-center justify-between gap-4"
          style={{ border: '1px solid rgba(245,158,11,0.25)', background: 'rgba(245,158,11,0.04)' }}>
          <div>
            <p className="text-sm font-semibold" style={{ color: '#FCD34D' }}>Automation not configured</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Complete setup to start your automated video pipeline.</p>
          </div>
          <button onClick={() => router.push('/onboarding')} className="btn-primary text-xs px-4 py-2 flex-shrink-0">
            <span>Set up →</span>
          </button>
        </motion.div>
      )}

      {/* Automation control card */}
      {schedule && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass p-6">

          {/* Top row */}
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${planMeta.color}15` }}>
                  <planMeta.icon size={14} style={{ color: planMeta.color }} />
                </div>
                <span className="text-xs font-semibold" style={{ color: planMeta.color }}>{planMeta.label}</span>
              </div>
              <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                Automation {schedule.active ? 'running' : 'paused'}
              </h2>
            </div>

            <button
              onClick={toggleAutomation}
              disabled={toggling}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all flex-shrink-0"
              style={schedule.active ? {
                background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: '#FCA5A5',
              } : {
                background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', color: '#34D399',
              }}
            >
              {toggling ? <Loader2 size={14} className="animate-spin" /> : schedule.active ? <Pause size={14} /> : <Play size={14} />}
              {schedule.active ? 'Pause' : 'Resume'}
            </button>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3 mb-5">
            {[
              {
                icon: Clock,
                label: 'Next run',
                value: schedule.active ? timeUntil(schedule.next_run) : '—',
                sub: schedule.next_run && schedule.active
                  ? formatDate(schedule.next_run)
                  : schedule.active ? `${schedule.run_time} · ${schedule.timezone}` : 'Paused',
              },
              {
                icon: CheckCircle2,
                label: 'Published',
                value: completedVideos.length,
                sub: 'total videos',
              },
              {
                icon: Video,
                label: 'In pipeline',
                value: activeVideos.length,
                sub: activeVideos.length === 1 ? 'video active' : 'videos active',
              },
            ].map(stat => (
              <div key={stat.label} className="rounded-2xl p-3.5 text-center" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }}>
                <stat.icon size={14} className="mx-auto mb-1.5" style={{ color: 'var(--text-muted)' }} />
                <p className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>{stat.value}</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{stat.sub}</p>
              </div>
            ))}
          </div>

          {/* Schedule summary */}
          <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
            <Calendar size={12} />
            Publishes at <span style={{ color: 'var(--text-secondary)' }}>{schedule.run_time}</span>
            <span style={{ color: 'var(--text-muted)' }}>·</span>
            <span style={{ color: 'var(--text-secondary)' }}>{schedule.timezone}</span>
            <span style={{ color: 'var(--text-muted)' }}>·</span>
            <span style={{ color: 'var(--text-secondary)' }}>{schedule.run_days.join(', ')}</span>
          </div>
        </motion.div>
      )}

      {/* Active pipeline videos */}
      <AnimatePresence>
        {activeVideos.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                In progress
              </p>
              <button onClick={load} className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                <RefreshCw size={11} /> Refresh
              </button>
            </div>
            <div className="space-y-2">
              {activeVideos.map(v => <VideoCard key={v.id} video={v} />)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Failed videos */}
      {videos.filter(v => v.pipeline_status === 'failed').length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>
            Failed
          </p>
          <div className="space-y-2">
            {videos.filter(v => v.pipeline_status === 'failed').map(v => (
              <VideoCard key={v.id} video={v} onRetry={generating ? undefined : generateVideo} />
            ))}
          </div>
        </div>
      )}

      {/* Analytics */}
      {videos.length > 0 && <Analytics videos={videos} />}

      {/* Completed videos */}
      {completedVideos.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>
            Published ({completedVideos.length})
          </p>
          <div className="space-y-2">
            {completedVideos.map(v => <VideoCard key={v.id} video={v} />)}
          </div>
        </div>
      )}

      {/* Empty state */}
      {videos.length === 0 && schedule && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="glass p-12 flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.2)' }}>
            <Sparkles size={28} style={{ color: '#A78BFA' }} />
          </div>
          <div>
            <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              Automation is live
            </p>
            <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              Your first video will be created automatically at the next scheduled time.
              Hit <strong style={{ color: 'var(--text-primary)' }}>Generate video</strong> above to run it now.
            </p>
          </div>
          <button onClick={() => router.push('/settings?tab=schedule')} className="btn-ghost text-sm flex items-center gap-1.5">
            Manage schedule →
          </button>
        </motion.div>
      )}

    </main>
  )
}
