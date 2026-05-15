'use client'
import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Sparkles, ChevronRight, Mic, Video, Check,
  Upload, AlertCircle, ArrowRight, Zap, TrendingUp, Rocket,
  Calendar, Clock, Play, Loader2,
} from 'lucide-react'
import Image from 'next/image'
import { getSupabase } from '@/lib/supabase'

const NICHES = [
  'Personal Finance', 'Fitness & Health', 'Tech & AI', 'Productivity',
  'Business & Entrepreneurship', 'Mindset & Self-Help', 'Crypto & Web3',
  'Travel', 'Food & Cooking', 'Relationships', 'Gaming', 'Fashion & Style',
  'Real Estate', 'Education', 'Parenting', 'Entertainment',
]

const VOICES = [
  { id: 'TX3LPaxmHKxFdv7VOQHJ', name: 'Liam',    desc: 'Energetic · Social Media · American', gender: 'male'   },
  { id: 'nPczCjzI2devNBz1zQrb', name: 'Brian',   desc: 'Deep · Resonant · American',          gender: 'male'   },
  { id: 'onwK4e9ZLuTAKqWW03F9', name: 'Daniel',  desc: 'Steady · Broadcaster · British',      gender: 'male'   },
  { id: 'IKne3meq5aSn9XLyUdCD', name: 'Charlie', desc: 'Confident · Energetic · Australian',  gender: 'male'   },
  { id: 'cjVigY5qzO86Huf0OWal', name: 'Eric',    desc: 'Smooth · Trustworthy · American',     gender: 'male'   },
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah',   desc: 'Mature · Confident · American',       gender: 'female' },
  { id: 'XrExE9yKIg1WjnnlVkGX', name: 'Matilda', desc: 'Professional · Upbeat · American',    gender: 'female' },
  { id: 'Xb7hH8MSUJpSbSDYk0k2', name: 'Alice',   desc: 'Clear · Educator · British',          gender: 'female' },
  { id: 'cgSgspJ2msm6clMCkdW9', name: 'Jessica', desc: 'Playful · Warm · American',           gender: 'female' },
  { id: 'pFZP5JQG7iQjIQuC4Bku', name: 'Lily',    desc: 'Velvety · Confident · British',       gender: 'female' },
]

const PLANS = [
  { id: 'starter', name: 'Starter', icon: Zap,        color: '#06B6D4', videos: 3,  label: '3 videos / week', desc: 'Mon · Wed · Fri',              days: ['mon','wed','fri'] },
  { id: 'growth',  name: 'Growth',  icon: TrendingUp,  color: '#8B5CF6', videos: 7,  label: '1 video / day',   desc: 'Every day',                    days: ['mon','tue','wed','thu','fri','sat','sun'], popular: true },
  { id: 'pro',     name: 'Pro',     icon: Rocket,      color: '#EC4899', videos: 21, label: '3 videos / day',  desc: 'Morning · Afternoon · Evening', days: ['mon','tue','wed','thu','fri','sat','sun'] },
]

const TIMEZONES = [
  'UTC','America/New_York','America/Chicago','America/Denver','America/Los_Angeles',
  'Europe/London','Europe/Paris','Europe/Berlin',
  'Asia/Dubai','Asia/Kolkata','Asia/Singapore','Asia/Tokyo','Australia/Sydney',
]

const AVATARS = [
  { id: 'Abigail_expressive_2024112501',  name: 'Abigail',  gender: 'female', style: 'Upper Body',      preview: 'https://files2.heygen.ai/avatar/v3/1ad51ab9fee24ae88af067206e14a1d8_44250/preview_target.webp' },
  { id: 'Aubrey_expressive_2024112701',   name: 'Aubrey',   gender: 'female', style: 'Upper Body',      preview: 'https://files2.heygen.ai/avatar/v3/c1794f8106eb4f9391b3f7283473ca9c_44710/preview_talk_1.webp' },
  { id: 'Bahar_expressive_2024112501',    name: 'Bahar',    gender: 'female', style: 'Upper Body',      preview: 'https://files2.heygen.ai/avatar/v3/2808dbe6335043d5b5d5215cc97c4d78_44540/preview_talk_2.webp' },
  { id: 'Annie_expressive10_public',      name: 'Annie',    gender: 'female', style: 'Grey Jacket',     preview: 'https://files2.heygen.ai/avatar/v3/b76b3d8f146c4a0ab7b2b865d87eb801_55500/preview_target.webp' },
  { id: 'Amanda_in_Blue_Shirt_Front',     name: 'Amanda',   gender: 'female', style: 'Blue Shirt',      preview: 'https://files2.heygen.ai/avatar/v3/74982c18df0f43fbbf304133b49b2170_35020/preview_target.webp' },
  { id: 'Aditya_public_4',               name: 'Aditya',   gender: 'male',   style: 'Brown Blazer',    preview: 'https://files2.heygen.ai/avatar/v3/17ad4b824e5a47e8b4f61e6a9cd346e7_62180/preview_target.webp' },
  { id: 'Adrian_public_3_20240312',      name: 'Adrian',   gender: 'male',   style: 'Blue Shirt',      preview: 'https://files2.heygen.ai/avatar/v3/696e5afe51ee4794aa232753fa703fea_14947/preview_talk_2.webp' },
  { id: 'Andrew_public_pro1_20230614',   name: 'Alex',     gender: 'male',   style: 'Black Suit',      preview: 'https://files2.heygen.ai/avatar/v3/ed0577c3046545018aade5e35fc6e491_2750/preview_target.webp' },
  { id: 'Brandon_expressive2_public',    name: 'Brandon',  gender: 'male',   style: 'Grey Suit',       preview: 'https://files2.heygen.ai/avatar/v3/5f57202f32dc4604845dc3da6372e5e4_53100/preview_target.webp' },
  { id: 'Armando_Casual_Front_public',   name: 'Armando',  gender: 'male',   style: 'Casual',          preview: 'https://files2.heygen.ai/avatar/v3/fa717f667b7b4e41b0d7e4fd320ab080_43280/preview_talk_1.webp' },
]

const STEPS = [
  { id: 1, label: 'Niche' },
  { id: 2, label: 'Voice' },
  { id: 3, label: 'Avatar' },
  { id: 4, label: 'Schedule' },
  { id: 5, label: 'YouTube' },
]

const TOTAL_STEPS = 5

type CloneStatus = 'idle' | 'recording' | 'recorded' | 'cloning' | 'done' | 'error'
type AvatarStatus = 'idle' | 'uploading' | 'done' | 'error'

function calcNextRun(runTime: string, tz: string, runDays: string[], from: Date): Date {
  const [hh, mm] = runTime.split(':').map(Number)
  const timeStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
  for (let offset = 0; offset <= 7; offset++) {
    const probe = new Date(from.getTime() + offset * 86_400_000)
    const dayName = probe.toLocaleDateString('en-US', { weekday: 'short', timeZone: tz }).toLowerCase()
    const dateInTz = probe.toLocaleDateString('en-CA', { timeZone: tz })
    if (!runDays.includes(dayName)) continue
    const utcGuess = new Date(`${dateInTz}T${timeStr}:00.000Z`)
    const tzWall  = new Date(utcGuess.toLocaleString('en-US', { timeZone: tz }))
    const utcWall = new Date(utcGuess.toLocaleString('en-US', { timeZone: 'UTC' }))
    const target  = new Date(utcGuess.getTime() + (utcWall.getTime() - tzWall.getTime()))
    if (target > from) return target
  }
  return new Date(from.getTime() + 86_400_000)
}

// ─── Inner component (needs useSearchParams) ──────────────────────────────────
function OnboardingInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [step, setStep] = useState(1)
  const [completing, setCompleting] = useState(false)
  const [ytError, setYtError] = useState(false)

  // Step 1 – Niche
  const [niche, setNiche] = useState('')
  const [customNiche, setCustomNiche] = useState('')

  // Step 2 – Voice
  const [voiceMode, setVoiceMode] = useState<'pick' | 'clone'>('pick')
  const [voiceId, setVoiceId] = useState<string>(VOICES[0].id)
  const [cloneStatus, setCloneStatus] = useState<CloneStatus>('idle')
  const [recorder, setRecorder] = useState<MediaRecorder | null>(null)
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [voiceError, setVoiceError] = useState<string | null>(null)

  // Step 3 – Avatar
  const [avatarMode, setAvatarMode] = useState<'pick' | 'clone'>('pick')
  const [avatarStatus, setAvatarStatus] = useState<AvatarStatus>('idle')
  const [avatarId, setAvatarId] = useState<string>(AVATARS[0].id)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarError, setAvatarError] = useState<string | null>(null)

  // Step 4 – Schedule
  const [plan, setPlan] = useState('growth')
  const [runTime, setRunTime] = useState('09:00')
  const [timezone, setTimezone] = useState('UTC')
  const [savingSchedule, setSavingSchedule] = useState(false)

  // ── Handle YouTube OAuth return ───────────────────────────────────────────
  useEffect(() => {
    const yt = searchParams.get('youtube')
    if (!yt) return
    if (yt === 'connected') {
      // YouTube tokens saved by callback — just mark onboarding done and go
      setCompleting(true)
      completeOnboarding()
    } else if (yt === 'error') {
      // OAuth failed — drop back to step 5 with an error banner
      setYtError(true)
      setStep(5)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Voice clone ───────────────────────────────────────────────────────────
  async function startRecording() {
    setVoiceError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const chunks: BlobPart[] = []
      const mr = new MediaRecorder(stream)
      mr.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data) }
      mr.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' })
        setAudioBlob(blob); setAudioUrl(URL.createObjectURL(blob))
        setCloneStatus('recorded')
        stream.getTracks().forEach(t => t.stop())
      }
      mr.start(); setRecorder(mr); setCloneStatus('recording')
      setTimeout(() => { if (mr.state === 'recording') mr.stop() }, 60000)
    } catch {
      setVoiceError('Microphone access denied.')
    }
  }

  async function cloneVoice() {
    if (!audioBlob) return
    setCloneStatus('cloning'); setVoiceError(null)
    const form = new FormData()
    form.append('audio', audioBlob, 'sample.webm')
    try {
      const res = await fetch('/api/voice/clone', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setVoiceId(data.voice_id); setCloneStatus('done')
    } catch (e: unknown) {
      setCloneStatus('error'); setVoiceError(e instanceof Error ? e.message : 'Failed')
    }
  }

  // ── Avatar clone ──────────────────────────────────────────────────────────
  async function uploadAvatar(file: File) {
    setAvatarFile(file); setAvatarStatus('uploading'); setAvatarError(null)
    const form = new FormData()
    form.append('video', file)
    try {
      const res = await fetch('/api/avatar/clone', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setAvatarId(data.avatar_id); setAvatarStatus('done')
    } catch (e: unknown) {
      setAvatarStatus('error'); setAvatarError(e instanceof Error ? e.message : 'Failed')
    }
  }

  // ── Step 4 → save profile + schedule, move to step 5 ────────────────────
  async function saveAndGoToYouTube() {
    setSavingSchedule(true)
    const sb = getSupabase()
    const { data: { user } } = await sb.auth.getUser()
    if (!user) { router.push('/auth'); return }

    const finalNiche = niche || customNiche
    const selectedPlan = PLANS.find(p => p.id === plan)!
    const nextRun = calcNextRun(runTime, timezone, selectedPlan.days, new Date())

    await Promise.all([
      sb.from('profiles').upsert({
        id: user.id,
        niche: finalNiche,
        heygen_avatar_id: avatarId ?? undefined,
        elevenlabs_voice_id: voiceId,
        // onboarding_complete stays false — set only after YouTube is connected
      }),
      sb.from('schedules').upsert({
        user_id: user.id, plan,
        videos_per_week: selectedPlan.videos,
        run_days: selectedPlan.days,
        run_time: runTime, timezone,
        active: true, next_run: nextRun.toISOString(),
      }, { onConflict: 'user_id' }),
    ])

    setSavingSchedule(false)
    setStep(5)
  }

  // ── Step 5 → mark onboarding done, go to dashboard ───────────────────────
  async function completeOnboarding() {
    const sb = getSupabase()
    const { data: { user } } = await sb.auth.getUser()
    if (!user) { router.push('/auth'); return }
    await sb.from('profiles').update({ onboarding_complete: true }).eq('id', user.id)
    router.push('/dashboard')
  }

  const selectedNiche = niche || customNiche

  // Full-screen loader shown while completing after OAuth return
  if (completing) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4" style={{ background: 'var(--bg-primary)' }}>
        <Loader2 size={32} className="animate-spin" style={{ color: '#8B5CF6' }} />
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Finishing setup…</p>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden" style={{ background: 'var(--bg-primary)' }}>
      <div className="orb orb-purple" style={{ width: 600, height: 600, top: '-10%', right: '-15%', opacity: 0.4 }} />
      <div className="orb orb-cyan"   style={{ width: 400, height: 400, bottom: '-5%', left: '-10%', opacity: 0.3, animationDelay: '5s' }} />
      <div className="absolute inset-0 grid-bg opacity-25 pointer-events-none" />

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between px-8 py-6 max-w-3xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #7C3AED, #6366F1)' }}>
            <Sparkles size={13} className="text-white" />
          </div>
          <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Snip-Z</span>
        </div>
        <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
          Setup — {step} of {TOTAL_STEPS}
        </p>
      </div>

      {/* Progress bar */}
      <div className="relative z-10 max-w-3xl mx-auto w-full px-8">
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${(step / TOTAL_STEPS) * 100}%` }} />
        </div>
      </div>

      {/* Step labels */}
      <div className="relative z-10 max-w-3xl mx-auto w-full px-8 flex justify-between mt-6 mb-10">
        {STEPS.map(s => (
          <div key={s.id} className="flex flex-col items-center gap-1.5 flex-1">
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all"
              style={
                s.id < step  ? { background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(16,185,129,0.4)', color: '#34D399' }
                : s.id === step ? { background: 'linear-gradient(135deg, #7C3AED, #6366F1)', color: 'white', boxShadow: '0 0 20px rgba(124,58,237,0.4)' }
                : { background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', color: 'var(--text-muted)' }
              }
            >
              {s.id < step ? <Check size={14} /> : s.id}
            </div>
            <span className="text-xs font-medium hidden md:block" style={{ color: s.id === step ? 'var(--text-primary)' : 'var(--text-muted)' }}>
              {s.label}
            </span>
          </div>
        ))}
      </div>

      {/* Step cards */}
      <div className="relative z-10 flex-1 max-w-3xl mx-auto w-full px-8 pb-12">
        <AnimatePresence mode="wait">

          {/* ── Step 1: Niche ─────────────────────────────────────────────── */}
          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3 }} className="glass p-8 md:p-10">
              <h2 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>What&apos;s your niche?</h2>
              <p className="text-sm mb-8" style={{ color: 'var(--text-secondary)' }}>Every automated video will research trending topics in this niche.</p>
              <div className="flex flex-wrap gap-2 mb-6">
                {NICHES.map(n => (
                  <button key={n} className={`niche-chip ${niche === n ? 'selected' : ''}`} onClick={() => { setNiche(n); setCustomNiche('') }}>{n}</button>
                ))}
              </div>
              <div className="mb-8">
                <label className="block text-xs font-semibold mb-2" style={{ color: 'var(--text-muted)' }}>Or type your own</label>
                <input className="input-dark" placeholder="e.g. Sustainable Living…" value={customNiche} onChange={e => { setCustomNiche(e.target.value); setNiche('') }} />
              </div>
              <button disabled={!selectedNiche} onClick={() => setStep(2)} className="btn-primary flex items-center gap-2 ml-auto">
                <span>Continue</span><ChevronRight size={15} className="relative z-10" />
              </button>
            </motion.div>
          )}

          {/* ── Step 2: Voice ─────────────────────────────────────────────── */}
          {step === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3 }} className="glass p-8 md:p-10">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(236,72,153,0.12)', border: '1px solid rgba(236,72,153,0.25)' }}>
                  <Mic size={18} style={{ color: '#EC4899' }} />
                </div>
                <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Choose your voice</h2>
              </div>
              <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                Pick a premade voice or record your own to clone it.
              </p>

              {/* Mode toggle */}
              <div className="flex rounded-xl p-1 mb-6" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)' }}>
                {(['pick', 'clone'] as const).map(m => (
                  <button key={m} onClick={() => setVoiceMode(m)}
                    className="flex-1 py-2 text-sm font-semibold rounded-lg transition-all"
                    style={voiceMode === m
                      ? { background: 'linear-gradient(135deg, #7C3AED, #6366F1)', color: 'white', boxShadow: '0 4px 16px rgba(124,58,237,0.3)' }
                      : { color: 'var(--text-muted)' }
                    }
                  >
                    {m === 'pick' ? 'Choose a voice' : 'Clone my voice'}
                  </button>
                ))}
              </div>

              {/* Pick mode */}
              {voiceMode === 'pick' && (
                <div className="space-y-2 mb-6">
                  {VOICES.map(v => (
                    <div key={v.id} onClick={() => setVoiceId(v.id)}
                      className="flex items-center justify-between px-4 py-3 rounded-xl cursor-pointer transition-all"
                      style={voiceId === v.id
                        ? { border: '1px solid #8B5CF6', background: 'rgba(139,92,246,0.1)' }
                        : { border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)' }
                      }
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                          style={{ background: v.gender === 'male' ? 'rgba(99,102,241,0.15)' : 'rgba(236,72,153,0.15)',
                                   color: v.gender === 'male' ? '#818CF8' : '#F9A8D4' }}>
                          {v.name[0]}
                        </div>
                        <div>
                          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{v.name}</p>
                          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{v.desc}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {voiceId === v.id && <Check size={15} style={{ color: '#8B5CF6' }} />}
                        <button
                          onClick={e => e.stopPropagation()}
                          className="p-1.5 rounded-lg"
                          style={{ color: 'var(--text-muted)' }}
                          title="Preview"
                        >
                          <Play size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Clone mode */}
              {voiceMode === 'clone' && (
                <div className="mb-6">
                  <div className="rounded-xl p-3 mb-4 flex items-start gap-2" style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)' }}>
                    <AlertCircle size={14} className="flex-shrink-0 mt-0.5" style={{ color: '#FCD34D' }} />
                    <p className="text-xs" style={{ color: '#FCD34D' }}>
                      Voice cloning requires a paid plan. On the free plan, use &quot;Choose a voice&quot; above.
                    </p>
                  </div>

                  {cloneStatus === 'idle' && (
                    <div className="flex flex-col items-center gap-4 py-6">
                      <div className="w-20 h-20 rounded-full flex items-center justify-center cursor-pointer"
                        style={{ background: 'rgba(236,72,153,0.12)', border: '2px solid rgba(236,72,153,0.3)' }}
                        onClick={startRecording}>
                        <Mic size={30} style={{ color: '#EC4899' }} />
                      </div>
                      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Click to record 30–60 seconds</p>
                    </div>
                  )}
                  {cloneStatus === 'recording' && (
                    <div className="flex flex-col items-center gap-4 py-6">
                      <div className="relative w-20 h-20 rounded-full flex items-center justify-center"
                        style={{ background: 'rgba(239,68,68,0.15)', border: '2px solid rgba(239,68,68,0.4)' }}>
                        <Mic size={30} className="text-red-400" />
                        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 animate-ping" />
                      </div>
                      <p className="text-sm font-medium text-red-400">Recording…</p>
                      <button onClick={() => recorder?.stop()} className="btn-ghost text-sm px-5 py-2">Stop</button>
                    </div>
                  )}
                  {cloneStatus === 'recorded' && audioUrl && (
                    <div className="space-y-3">
                      <audio controls src={audioUrl} className="w-full rounded-xl" />
                      <div className="flex gap-3">
                        <button onClick={() => { setCloneStatus('idle'); setAudioBlob(null); setAudioUrl(null) }} className="btn-ghost text-sm flex-1">Re-record</button>
                        <button onClick={cloneVoice} className="btn-primary text-sm flex-1"><span>Clone Voice</span></button>
                      </div>
                    </div>
                  )}
                  {cloneStatus === 'cloning' && (
                    <div className="flex flex-col items-center gap-4 py-6">
                      <div className="w-10 h-10 rounded-full border-2 animate-spin" style={{ borderColor: '#EC4899', borderTopColor: 'transparent' }} />
                      <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Cloning your voice…</p>
                    </div>
                  )}
                  {cloneStatus === 'done' && (
                    <div className="flex items-center gap-3 px-4 py-3 rounded-xl" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
                      <Check size={16} className="text-emerald-400" /><span className="text-sm text-emerald-400 font-medium">Voice cloned successfully!</span>
                    </div>
                  )}
                  {cloneStatus === 'error' && voiceError && (
                    <div className="flex items-start gap-3 px-4 py-3 rounded-xl" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
                      <AlertCircle size={15} className="text-red-400 flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-red-400">{voiceError}</span>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-between mt-2">
                <button onClick={() => setStep(1)} className="btn-ghost text-sm">← Back</button>
                <button onClick={() => setStep(3)}
                  disabled={cloneStatus === 'cloning' || cloneStatus === 'recording'}
                  className="btn-primary text-sm flex items-center gap-2">
                  <span>Continue</span><ChevronRight size={14} className="relative z-10" />
                </button>
              </div>
            </motion.div>
          )}

          {/* ── Step 3: Avatar ────────────────────────────────────────────── */}
          {step === 3 && (
            <motion.div key="s3" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3 }} className="glass p-8 md:p-10">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.25)' }}>
                  <Video size={18} style={{ color: '#F59E0B' }} />
                </div>
                <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Choose your avatar</h2>
              </div>
              <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                Pick a premade avatar or upload a video to clone yourself.
              </p>

              {/* Mode toggle */}
              <div className="flex rounded-xl p-1 mb-6" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)' }}>
                {(['pick', 'clone'] as const).map(m => (
                  <button key={m} onClick={() => setAvatarMode(m)}
                    className="flex-1 py-2 text-sm font-semibold rounded-lg transition-all"
                    style={avatarMode === m
                      ? { background: 'linear-gradient(135deg, #7C3AED, #6366F1)', color: 'white', boxShadow: '0 4px 16px rgba(124,58,237,0.3)' }
                      : { color: 'var(--text-muted)' }
                    }
                  >
                    {m === 'pick' ? 'Choose an avatar' : 'Clone my avatar'}
                  </button>
                ))}
              </div>

              {/* Pick mode */}
              {avatarMode === 'pick' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
                  {AVATARS.map(av => (
                    <div key={av.id} onClick={() => setAvatarId(av.id)}
                      className="relative rounded-xl overflow-hidden cursor-pointer transition-all"
                      style={avatarId === av.id
                        ? { border: '2px solid #8B5CF6', boxShadow: '0 0 20px rgba(139,92,246,0.3)' }
                        : { border: '2px solid transparent', outline: '1px solid var(--border)' }
                      }
                    >
                      <Image src={av.preview} alt={av.name} width={200} height={267} className="w-full aspect-[3/4] object-cover" unoptimized />
                      <div className="absolute inset-x-0 bottom-0 px-2 py-1.5" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)' }}>
                        <p className="text-xs font-semibold text-white">{av.name}</p>
                        <p className="text-xs" style={{ color: 'rgba(255,255,255,0.55)' }}>{av.style}</p>
                      </div>
                      {avatarId === av.id && (
                        <div className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center" style={{ background: '#8B5CF6' }}>
                          <Check size={11} className="text-white" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Clone mode */}
              {avatarMode === 'clone' && (
                <div className="mb-6">
                  <div className="rounded-xl p-3 mb-4 flex items-start gap-2" style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)' }}>
                    <AlertCircle size={14} className="flex-shrink-0 mt-0.5" style={{ color: '#FCD34D' }} />
                    <p className="text-xs" style={{ color: '#FCD34D' }}>
                      Avatar cloning requires a paid plan. On the free plan, use &quot;Choose an avatar&quot; above.
                    </p>
                  </div>
                  <div className="rounded-xl p-4 mb-4 space-y-1" style={{ background: 'rgba(245,158,11,0.04)', border: '1px solid rgba(245,158,11,0.12)' }}>
                    <p className="text-xs font-semibold mb-2" style={{ color: '#FCD34D' }}>Tips for best results:</p>
                    {['Good lighting, face clearly visible', 'Look directly at the camera', 'Speak naturally for 30–60 seconds', 'Avoid background noise'].map(t => (
                      <p key={t} className="text-xs" style={{ color: 'var(--text-secondary)' }}><span style={{ color: '#FCD34D' }}>·</span> {t}</p>
                    ))}
                  </div>
                  {avatarStatus === 'idle' && (
                    <label className="flex flex-col items-center gap-4 py-10 rounded-2xl cursor-pointer" style={{ border: '2px dashed rgba(245,158,11,0.3)', background: 'rgba(245,158,11,0.03)' }}>
                      <Upload size={32} style={{ color: '#F59E0B', opacity: 0.7 }} />
                      <div className="text-center">
                        <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Upload video</p>
                        <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>MP4 · MOV · up to 500MB</p>
                      </div>
                      <input type="file" accept="video/*" className="hidden" onChange={e => e.target.files?.[0] && uploadAvatar(e.target.files[0])} />
                    </label>
                  )}
                  {avatarStatus === 'uploading' && (
                    <div className="flex flex-col items-center gap-4 py-10">
                      <div className="w-12 h-12 rounded-full border-2 animate-spin" style={{ borderColor: '#F59E0B', borderTopColor: 'transparent' }} />
                      <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Uploading {avatarFile?.name}…</p>
                    </div>
                  )}
                  {avatarStatus === 'done' && (
                    <div className="flex items-center gap-3 px-4 py-3 rounded-xl" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
                      <Check size={16} className="text-emerald-400" /><span className="text-sm text-emerald-400 font-medium">Avatar created!</span>
                    </div>
                  )}
                  {avatarError && (
                    <div className="flex items-start gap-3 px-4 py-3 rounded-xl" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
                      <AlertCircle size={15} className="text-red-400 flex-shrink-0 mt-0.5" /><span className="text-sm text-red-400">{avatarError}</span>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-between mt-2">
                <button onClick={() => setStep(2)} className="btn-ghost text-sm">← Back</button>
                <button onClick={() => setStep(4)} disabled={avatarStatus === 'uploading'} className="btn-primary text-sm flex items-center gap-2">
                  <span>Continue</span><ChevronRight size={14} className="relative z-10" />
                </button>
              </div>
            </motion.div>
          )}

          {/* ── Step 4: Schedule ──────────────────────────────────────────── */}
          {step === 4 && (
            <motion.div key="s4" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3 }} className="glass p-8 md:p-10 space-y-8">
              <div>
                <h2 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Set your automation</h2>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Snip-Z will research, produce, and publish videos completely hands-free.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-3" style={{ color: 'var(--text-muted)' }}>Publishing plan</label>
                <div className="grid grid-cols-3 gap-3">
                  {PLANS.map(p => (
                    <div key={p.id} onClick={() => setPlan(p.id)}
                      className="relative rounded-2xl p-4 cursor-pointer transition-all"
                      style={plan === p.id
                        ? { border: `1px solid ${p.color}`, background: `${p.color}12`, boxShadow: `0 0 24px ${p.color}20` }
                        : { border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)' }
                      }
                    >
                      {p.popular && (
                        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: p.color, color: 'white' }}>Popular</span>
                      )}
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{ background: `${p.color}18` }}>
                        <p.icon size={17} style={{ color: p.color }} />
                      </div>
                      <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{p.name}</p>
                      <p className="text-xs font-semibold mt-0.5" style={{ color: p.color }}>{p.label}</p>
                      <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{p.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold mb-2" style={{ color: 'var(--text-muted)' }}>
                    <Clock size={12} /> Publish time
                  </label>
                  <input type="time" value={runTime} onChange={e => setRunTime(e.target.value)} className="input-dark" />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold mb-2" style={{ color: 'var(--text-muted)' }}>
                    <Calendar size={12} /> Timezone
                  </label>
                  <select value={timezone} onChange={e => setTimezone(e.target.value)} className="input-dark">
                    {TIMEZONES.map(tz => <option key={tz} value={tz}>{tz}</option>)}
                  </select>
                </div>
              </div>

              <div className="rounded-2xl p-4" style={{ background: 'rgba(139,92,246,0.06)', border: '1px solid rgba(139,92,246,0.2)' }}>
                <p className="text-xs font-semibold mb-2" style={{ color: '#C4B5FD' }}>Automation summary</p>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Snip-Z will research <strong style={{ color: 'var(--text-primary)' }}>{selectedNiche || 'your niche'}</strong> trends,
                  write a script, generate voiceover &amp; avatar, and publish{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>{PLANS.find(p => p.id === plan)?.label}</strong> at{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>{runTime} {timezone}</strong>.
                </p>
                <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>You can pause or change this anytime from the dashboard.</p>
              </div>

              <div className="flex justify-between">
                <button onClick={() => setStep(3)} className="btn-ghost text-sm">← Back</button>
                <button onClick={saveAndGoToYouTube} disabled={savingSchedule} className="btn-primary flex items-center gap-2">
                  {savingSchedule
                    ? <><Loader2 size={14} className="animate-spin relative z-10" /><span>Saving…</span></>
                    : <><span>Continue</span><ChevronRight size={15} className="relative z-10" /></>
                  }
                </button>
              </div>
            </motion.div>
          )}

          {/* ── Step 5: YouTube ───────────────────────────────────────────── */}
          {step === 5 && (
            <motion.div key="s5" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3 }} className="glass p-8 md:p-10">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="#EF4444"><path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.54 3.5 12 3.5 12 3.5s-7.54 0-9.38.55A3.02 3.02 0 0 0 .5 6.19C0 8.04 0 12 0 12s0 3.96.5 5.81a3.02 3.02 0 0 0 2.12 2.14C4.46 20.5 12 20.5 12 20.5s7.54 0 9.38-.55a3.02 3.02 0 0 0 2.12-2.14C24 15.96 24 12 24 12s0-3.96-.5-5.81zM9.75 15.5v-7l6.5 3.5-6.5 3.5z"/></svg>
                </div>
                <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Connect YouTube</h2>
              </div>
              <p className="text-sm mb-8" style={{ color: 'var(--text-secondary)' }}>
                Snip-Z needs access to your YouTube channel to automatically publish your videos. You&apos;ll be redirected to Google to grant permission.
              </p>

              {/* Error banner (shown after failed OAuth) */}
              {ytError && (
                <div className="flex items-start gap-3 px-4 py-3 rounded-xl mb-6" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
                  <AlertCircle size={15} className="text-red-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-red-400">Connection failed</p>
                    <p className="text-xs text-red-400 mt-0.5">Google rejected the request. Please try again or check that your Google account has a YouTube channel.</p>
                  </div>
                </div>
              )}

              {/* What we access */}
              <div className="rounded-2xl p-4 mb-6 space-y-2" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }}>
                <p className="text-xs font-semibold mb-3" style={{ color: 'var(--text-muted)' }}>What Snip-Z will access</p>
                {[
                  { icon: '📤', label: 'Upload videos to your channel', note: 'Only videos we generate for you' },
                  { icon: '🖼️', label: 'Set video thumbnails', note: 'AI-generated thumbnails for each video' },
                  { icon: '🔒', label: 'Nothing else', note: 'We cannot read, delete, or manage existing content' },
                ].map(item => (
                  <div key={item.label} className="flex items-start gap-3">
                    <span className="text-base mt-0.5">{item.icon}</span>
                    <div>
                      <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{item.label}</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.note}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Connect button */}
              <a
                href="/api/auth/youtube?from=onboarding"
                className="btn-primary w-full flex items-center justify-center gap-2 py-3 mb-4 no-underline"
                style={{ background: 'linear-gradient(135deg, #DC2626, #B91C1C)' }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="white" className="relative z-10"><path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.54 3.5 12 3.5 12 3.5s-7.54 0-9.38.55A3.02 3.02 0 0 0 .5 6.19C0 8.04 0 12 0 12s0 3.96.5 5.81a3.02 3.02 0 0 0 2.12 2.14C4.46 20.5 12 20.5 12 20.5s7.54 0 9.38-.55a3.02 3.02 0 0 0 2.12-2.14C24 15.96 24 12 24 12s0-3.96-.5-5.81zM9.75 15.5v-7l6.5 3.5-6.5 3.5z"/></svg>
                <span className="relative z-10">Connect YouTube account</span>
                <ArrowRight size={14} className="relative z-10" />
              </a>

              {/* Skip */}
              <button
                onClick={completeOnboarding}
                className="w-full py-2.5 text-sm font-medium rounded-xl transition-all"
                style={{ color: 'var(--text-muted)', background: 'transparent', border: '1px solid var(--border)' }}
              >
                Skip for now — I&apos;ll connect later in Settings
              </button>

              <p className="text-xs text-center mt-4" style={{ color: 'var(--text-muted)' }}>
                Skipping means videos will be generated but not published to YouTube automatically.
              </p>

              <div className="flex justify-start mt-6">
                <button onClick={() => setStep(4)} className="btn-ghost text-sm">← Back</button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  )
}

// ─── Exported page (wraps with Suspense for useSearchParams) ─────────────────
export default function OnboardingPage() {
  return (
    <Suspense>
      <OnboardingInner />
    </Suspense>
  )
}
