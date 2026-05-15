'use client'
import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Play, Pause, ExternalLink, AlertCircle,
  Loader2, Zap, TrendingUp, Rocket, Film,
  CheckCircle2, X,
} from 'lucide-react'
import { getSupabase } from '@/lib/supabase'
import TiltCard from '@/components/TiltCard'

// ── Types ─────────────────────────────────────────────────────────────────────

type PipelineStatus =
  | 'pending' | 'researching' | 'scripting' | 'voicing'
  | 'rendering' | 'compositing' | 'review' | 'uploading' | 'done' | 'failed'

interface ReelRow {
  id: string
  topic: string
  niche: string | null
  hook_text: string | null
  pipeline_status: PipelineStatus
  pipeline_error: string | null
  composed_video_url: string | null
  instagram_permalink: string | null
  thumbnail_url: string | null
  created_at: string
  automated: boolean
}

interface Schedule {
  id: string
  plan: string
  active: boolean
  instagram_active: boolean
  next_run: string | null
}

// ── Status metadata ────────────────────────────────────────────────────────────

const STATUS_META: Record<PipelineStatus, { label: string; color: string }> = {
  pending:      { label: 'Queued',      color: '#6B7280' },
  researching:  { label: 'Researching', color: '#8B5CF6' },
  scripting:    { label: 'Scripting',   color: '#7C3AED' },
  voicing:      { label: 'Voicing',     color: '#6366F1' },
  rendering:    { label: 'Rendering',   color: '#3B82F6' },
  compositing:  { label: 'Compositing', color: '#06B6D4' },
  review:       { label: 'Review',      color: '#F59E0B' },
  uploading:    { label: 'Uploading',   color: '#10B981' },
  done:         { label: 'Published',   color: '#34D399' },
  failed:       { label: 'Failed',      color: '#EF4444' },
}

const ACTIVE_STATUSES: PipelineStatus[] = [
  'pending', 'researching', 'scripting', 'voicing', 'rendering', 'compositing', 'uploading',
]

const PIPELINE_STEPS: PipelineStatus[] = [
  'researching', 'scripting', 'voicing', 'rendering', 'compositing',
]

// ── Pipeline bar ──────────────────────────────────────────────────────────────

function PipelineBar({ status }: { status: PipelineStatus }) {
  const idx = PIPELINE_STEPS.indexOf(status)
  const pct = idx < 0 ? 0 : Math.round(((idx + 1) / PIPELINE_STEPS.length) * 100)
  const meta = STATUS_META[status]

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span style={{ color: meta.color }}>{meta.label}…</span>
        <span style={{ color: 'var(--text-muted)' }}>{pct}%</span>
      </div>
      <div className="h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
        <motion.div
          className="h-full rounded-full"
          style={{ background: `linear-gradient(90deg, ${meta.color}80, ${meta.color})` }}
          initial={{ width: '0%' }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
    </div>
  )
}

// ── Instagram logo SVG ────────────────────────────────────────────────────────

function InstagramIcon({ size = 16, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
      <circle cx="12" cy="12" r="4.5"/>
      <circle cx="17.5" cy="6.5" r="0.5" fill={color} stroke="none"/>
    </svg>
  )
}

// ── Reel card ─────────────────────────────────────────────────────────────────

function ReelCard({ reel, onPublished }: { reel: ReelRow; onPublished?: () => void }) {
  const meta = STATUS_META[reel.pipeline_status]
  const isActive = ACTIVE_STATUSES.includes(reel.pipeline_status)
  const isReview = reel.pipeline_status === 'review'
  const [publishing, setPublishing] = useState(false)
  const [publishError, setPublishError] = useState<string | null>(null)

  async function handlePublish() {
    setPublishing(true)
    setPublishError(null)
    try {
      const res = await fetch('/api/instagram/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reel_id: reel.id }),
      })
      const data = await res.json()
      if (!res.ok) {
        setPublishError(data.error ?? 'Publishing failed. Please try again.')
        return
      }
      onPublished?.()
    } catch {
      setPublishError('Something went wrong. Please try again.')
    } finally {
      setPublishing(false)
    }
  }

  return (
    <TiltCard
      className="glass p-4 space-y-3"
      intensity={isReview ? 8 : 5}
      lightBorder={isActive || isReview}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
          {reel.hook_text || reel.topic || 'Researching topic…'}
        </p>
        <span
          className="text-xs font-bold px-2.5 py-1 rounded-full flex-shrink-0 flex items-center gap-1.5"
          style={{ background: `${meta.color}15`, color: meta.color, border: `1px solid ${meta.color}30` }}
        >
          {(isActive || isReview) && (
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: meta.color, animation: isReview ? 'none' : 'ping 1s cubic-bezier(0,0,0.2,1) infinite' }}
            />
          )}
          {meta.label}
        </span>
      </div>

      {/* Progress bar for active pipeline */}
      {isActive && <PipelineBar status={reel.pipeline_status} />}

      {/* ── REVIEW STATE: video player + approve/discard ── */}
      {isReview && reel.composed_video_url && (
        <div className="space-y-3">
          {/* Video player — 9:16 aspect ratio */}
          <div
            className="relative w-full overflow-hidden rounded-xl"
            style={{ paddingBottom: '177.77%', background: '#0a0e1a', border: '1px solid rgba(245,158,11,0.3)' }}
          >
            <video
              src={reel.composed_video_url}
              controls
              playsInline
              className="absolute inset-0 w-full h-full object-contain"
              style={{ background: '#0a0e1a' }}
            />
          </div>

          {/* Review prompt */}
          <div className="rounded-xl px-4 py-3 space-y-3"
            style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)' }}>
            <p className="text-xs font-semibold" style={{ color: '#FCD34D' }}>
              Review your reel before publishing
            </p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Watch the video above. If it looks good, publish it to Instagram. If not, discard and generate a new one.
            </p>

            {publishError && (
              <p className="text-xs text-red-400 flex items-center gap-1.5">
                <AlertCircle size={11} className="flex-shrink-0" /> {publishError}
              </p>
            )}

            <div className="flex gap-2">
              <button
                onClick={handlePublish}
                disabled={publishing}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all"
                style={{ background: publishing ? 'rgba(225,48,108,0.4)' : 'linear-gradient(135deg, #E1306C, #833AB4)' }}
              >
                {publishing
                  ? <><Loader2 size={13} className="animate-spin" /> Publishing…</>
                  : <><CheckCircle2 size={13} /> Publish to Instagram</>}
              </button>
              <button
                disabled={publishing}
                onClick={async () => {
                  if (!confirm('Discard this reel? It cannot be recovered.')) return
                  await fetch('/api/instagram/pipeline/discard', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ reel_id: reel.id }),
                  })
                  onPublished?.()
                }}
                className="px-3 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center gap-1"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}
              >
                <X size={13} /> Discard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Failed */}
      {reel.pipeline_status === 'failed' && (
        <p className="text-xs text-red-400 flex items-center gap-1.5">
          <AlertCircle size={12} className="flex-shrink-0" />
          Generation failed. Please check back later.
        </p>
      )}

      {/* Published */}
      {reel.pipeline_status === 'done' && reel.instagram_permalink && (
        <a
          href={reel.instagram_permalink}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold justify-center transition-all"
          style={{ background: 'linear-gradient(135deg, #E1306C, #833AB4)', color: 'white' }}
        >
          <InstagramIcon size={12} color="white" /> View on Instagram <ExternalLink size={10} />
        </a>
      )}

      {/* Timestamp */}
      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
        {new Date(reel.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
        {reel.automated && (
          <span className="ml-2 px-1.5 py-0.5 rounded text-xs" style={{ background: 'rgba(139,92,246,0.1)', color: '#A78BFA' }}>auto</span>
        )}
      </p>
    </TiltCard>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

const PLAN_META = {
  starter: { label: 'Starter', color: '#06B6D4', icon: Zap },
  growth:  { label: 'Growth',  color: '#8B5CF6', icon: TrendingUp },
  pro:     { label: 'Pro',     color: '#EC4899', icon: Rocket },
}

export default function InstagramPage() {
  const router = useRouter()
  const [reels, setReels] = useState<ReelRow[]>([])
  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [igConnected, setIgConnected] = useState(false)
  const [loading, setLoading] = useState(true)
  const [toggling, setToggling] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [generateError, setGenerateError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const sb = getSupabase()
    const { data: { user } } = await sb.auth.getUser()
    if (!user) { router.push('/auth'); return }

    const [{ data: sched }, { data: igToken }, { data: reelData }] = await Promise.all([
      sb.from('schedules').select('*').eq('user_id', user.id).single(),
      sb.from('instagram_tokens').select('id').eq('user_id', user.id).single(),
      sb.from('instagram_reels').select('*').eq('user_id', user.id)
        .order('created_at', { ascending: false }).limit(20),
    ])

    setSchedule(sched)
    setIgConnected(!!igToken)
    setReels(reelData ?? [])
    setLoading(false)
  }, [router])

  useEffect(() => { load() }, [load])

  // Poll active reels every 15s
  useEffect(() => {
    const hasActive = reels.some(r => ACTIVE_STATUSES.includes(r.pipeline_status))
    if (!hasActive) return
    const t = setInterval(() => load(), 15_000)
    return () => clearInterval(t)
  }, [reels, load])

  async function toggleInstagram() {
    if (!schedule) return
    setToggling(true)
    const sb = getSupabase()
    const { data } = await sb.from('schedules')
      .update({ instagram_active: !schedule.instagram_active })
      .eq('id', schedule.id).select().single()
    if (data) setSchedule(data)
    setToggling(false)
  }

  async function generateReel() {
    setGenerating(true)
    setGenerateError(null)
    try {
      const res = await fetch('/api/instagram/pipeline/start', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) {
        const safeMessages = [
          'Set your niche in Settings before generating.',
          'A reel is already being generated. Wait for it to finish.',
          'Connect your Instagram account in Settings before generating.',
        ]
        const msg = data.error ?? ''
        setGenerateError(safeMessages.includes(msg) ? msg : 'Reel generation failed. Please try again.')
        return
      }
      await load()
    } catch {
      setGenerateError('Something went wrong. Please try again.')
    } finally {
      setGenerating(false)
    }
  }

  const activeReels = reels.filter(r => ACTIVE_STATUSES.includes(r.pipeline_status))
  const reviewReels = reels.filter(r => r.pipeline_status === 'review')
  const publishedReels = reels.filter(r => r.pipeline_status === 'done')
  const failedReels = reels.filter(r => r.pipeline_status === 'failed')
  const planMeta = PLAN_META[(schedule?.plan ?? 'starter') as keyof typeof PLAN_META]

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="glass p-6 animate-pulse" style={{ height: 80 }} />
        ))}
      </div>
    )
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-8 space-y-4">

      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #E1306C, #833AB4)' }}>
            <InstagramIcon size={16} color="white" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Instagram Reels
            </h1>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              AI-generated 9:16 vertical Reels
            </p>
          </div>
        </div>

        {igConnected && (
          <button
            onClick={generateReel}
            disabled={generating}
            className="btn-primary flex items-center gap-1.5 px-4 py-2 text-sm"
            style={{ background: 'linear-gradient(135deg, #E1306C, #833AB4)' }}
          >
            {generating
              ? <><Loader2 size={13} className="animate-spin" /><span>Generating…</span></>
              : <><Film size={13} /><span>Generate reel</span></>}
          </button>
        )}
      </div>

      {/* Generate error */}
      <AnimatePresence>
        {generateError && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="glass p-4 flex items-center gap-3"
            style={{ border: '1px solid rgba(239,68,68,0.25)', background: 'rgba(239,68,68,0.04)' }}>
            <AlertCircle size={15} className="flex-shrink-0 text-red-400" />
            <p className="text-sm text-red-400">{generateError}</p>
            <button onClick={() => setGenerateError(null)} className="ml-auto text-xs" style={{ color: 'var(--text-muted)' }}>Dismiss</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Instagram not connected */}
      {!igConnected && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="glass p-6 flex items-center justify-between gap-4"
          style={{ border: '1px solid rgba(225,48,108,0.25)', background: 'rgba(225,48,108,0.04)' }}>
          <div>
            <p className="text-sm font-semibold" style={{ color: '#F9A8D4' }}>Instagram not connected</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Connect your Instagram Business account to start publishing Reels.
            </p>
          </div>
          <a
            href="/api/auth/instagram"
            className="flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all"
            style={{ background: 'linear-gradient(135deg, #E1306C, #833AB4)' }}
          >
            Connect
          </a>
        </motion.div>
      )}

      {/* Automation control */}
      {igConnected && schedule && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass p-6">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${planMeta.color}15` }}>
                  <planMeta.icon size={14} style={{ color: planMeta.color }} />
                </div>
                <span className="text-xs font-semibold" style={{ color: planMeta.color }}>{planMeta.label}</span>
              </div>
              <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                Instagram automation {schedule.instagram_active ? 'running' : 'paused'}
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Uses your YouTube schedule timing · {publishedReels.length} reel{publishedReels.length !== 1 ? 's' : ''} published
              </p>
            </div>

            {/* Toggle */}
            <button
              onClick={toggleInstagram}
              disabled={toggling}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all flex-shrink-0"
              style={schedule.instagram_active
                ? { background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#FCA5A5' }
                : { background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', color: '#6EE7B7' }
              }
            >
              {toggling
                ? <Loader2 size={13} className="animate-spin" />
                : schedule.instagram_active
                  ? <><Pause size={13} /> Pause</>
                  : <><Play size={13} /> Resume</>
              }
            </button>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Published', value: publishedReels.length, color: '#34D399' },
              { label: 'In pipeline', value: activeReels.length, color: '#818CF8' },
              { label: 'Failed', value: failedReels.length, color: '#F87171' },
            ].map(stat => (
              <div key={stat.label} className="rounded-xl p-3 text-center"
                style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)' }}>
                <p className="text-xl font-bold" style={{ color: stat.color }}>{stat.value}</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{stat.label}</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Ready to review */}
      <AnimatePresence>
        {reviewReels.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: '#F59E0B' }}>
              Ready to Review ({reviewReels.length})
            </p>
            <div className="space-y-4">
              {reviewReels.map(r => <ReelCard key={r.id} reel={r} onPublished={load} />)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active reels */}
      <AnimatePresence>
        {activeReels.length > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>
              In Pipeline ({activeReels.length})
            </p>
            <div className="space-y-2">
              {activeReels.map(r => <ReelCard key={r.id} reel={r} />)}
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Failed reels */}
      {failedReels.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>
            Failed
          </p>
          <div className="space-y-2">
            {failedReels.map(r => <ReelCard key={r.id} reel={r} />)}
          </div>
        </div>
      )}

      {/* Published reels */}
      {publishedReels.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>
            Published ({publishedReels.length})
          </p>
          <div className="space-y-2">
            {publishedReels.map(r => <ReelCard key={r.id} reel={r} />)}
          </div>
        </div>
      )}

      {/* Empty state */}
      {reels.length === 0 && igConnected && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="glass p-12 flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, rgba(225,48,108,0.1), rgba(131,58,180,0.1))', border: '1px solid rgba(225,48,108,0.2)' }}>
            <InstagramIcon size={28} color="#E1306C" />
          </div>
          <div>
            <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              No reels yet
            </p>
            <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              Enable automation above or hit Generate reel to create your first AI-powered Instagram Reel.
            </p>
          </div>
        </motion.div>
      )}

      {/* How it works */}
      {reels.length === 0 && !igConnected && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="glass p-6 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            6-layer ReelForge pipeline
          </p>
          {[
            { icon: '🎨', step: 'Background', desc: 'Cinematic dark environment generated per topic' },
            { icon: '🧑‍💼', step: 'Avatar', desc: 'HeyGen AI avatar lip-synced to voiceover' },
            { icon: '✨', step: 'Overlays', desc: 'Depth-creating particle and holographic elements' },
            { icon: '📝', step: 'Text', desc: 'Hook, word-by-word captions, and CTA animations' },
            { icon: '🎵', step: 'Audio', desc: 'ElevenLabs voiceover + processed audio mix' },
            { icon: '🎬', step: 'Post-production', desc: 'Teal-orange color grade, vignette, film grain' },
          ].map(item => (
            <div key={item.step} className="flex items-start gap-3">
              <span className="text-lg flex-shrink-0">{item.icon}</span>
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Layer: {item.step}</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.desc}</p>
              </div>
            </div>
          ))}
        </motion.div>
      )}

    </main>
  )
}
