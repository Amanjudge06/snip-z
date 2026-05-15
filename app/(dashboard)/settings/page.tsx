'use client'
import { useState, useEffect, useCallback, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LogOut, Check, AlertCircle, Loader2, Save, Trash2,
  ChevronDown, Zap, TrendingUp, Rocket,
} from 'lucide-react'
import { getSupabase } from '@/lib/supabase'
import { toast } from 'sonner'

// ─── Constants ────────────────────────────────────────────────────────────────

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

const AVATARS = [
  { id: 'Abigail_expressive_2024112501',  name: 'Abigail',  gender: 'female', style: 'Upper Body',   preview: 'https://files2.heygen.ai/avatar/v3/1ad51ab9fee24ae88af067206e14a1d8_44250/preview_target.webp' },
  { id: 'Aubrey_expressive_2024112701',   name: 'Aubrey',   gender: 'female', style: 'Upper Body',   preview: 'https://files2.heygen.ai/avatar/v3/c1794f8106eb4f9391b3f7283473ca9c_44710/preview_talk_1.webp' },
  { id: 'Bahar_expressive_2024112501',    name: 'Bahar',    gender: 'female', style: 'Upper Body',   preview: 'https://files2.heygen.ai/avatar/v3/2808dbe6335043d5b5d5215cc97c4d78_44540/preview_talk_2.webp' },
  { id: 'Annie_expressive10_public',      name: 'Annie',    gender: 'female', style: 'Grey Jacket',  preview: 'https://files2.heygen.ai/avatar/v3/b76b3d8f146c4a0ab7b2b865d87eb801_55500/preview_target.webp' },
  { id: 'Amanda_in_Blue_Shirt_Front',     name: 'Amanda',   gender: 'female', style: 'Blue Shirt',   preview: 'https://files2.heygen.ai/avatar/v3/74982c18df0f43fbbf304133b49b2170_35020/preview_target.webp' },
  { id: 'Aditya_public_4',               name: 'Aditya',   gender: 'male',   style: 'Brown Blazer', preview: 'https://files2.heygen.ai/avatar/v3/17ad4b824e5a47e8b4f61e6a9cd346e7_62180/preview_target.webp' },
  { id: 'Adrian_public_3_20240312',      name: 'Adrian',   gender: 'male',   style: 'Blue Shirt',   preview: 'https://files2.heygen.ai/avatar/v3/696e5afe51ee4794aa232753fa703fea_14947/preview_talk_2.webp' },
  { id: 'Andrew_public_pro1_20230614',   name: 'Alex',     gender: 'male',   style: 'Black Suit',   preview: 'https://files2.heygen.ai/avatar/v3/ed0577c3046545018aade5e35fc6e491_2750/preview_target.webp' },
  { id: 'Brandon_expressive2_public',    name: 'Brandon',  gender: 'male',   style: 'Grey Suit',    preview: 'https://files2.heygen.ai/avatar/v3/5f57202f32dc4604845dc3da6372e5e4_53100/preview_target.webp' },
  { id: 'Armando_Casual_Front_public',   name: 'Armando',  gender: 'male',   style: 'Casual',       preview: 'https://files2.heygen.ai/avatar/v3/fa717f667b7b4e41b0d7e4fd320ab080_43280/preview_talk_1.webp' },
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

const VALID_TABS = ['profile','voice','avatar','schedule','account']

// ─── SaveBar ──────────────────────────────────────────────────────────────────
function SaveBar({ saving, saved, onSave }: { saving: boolean; saved: boolean; onSave: () => void }) {
  return (
    <div className="flex items-center justify-end pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
      <button
        onClick={onSave}
        disabled={saving}
        className="btn-primary flex items-center gap-2 px-6 py-2.5 text-sm"
      >
        {saving ? (
          <><Loader2 size={14} className="animate-spin" /><span>Saving…</span></>
        ) : saved ? (
          <><Check size={14} /><span>Saved</span></>
        ) : (
          <><Save size={14} /><span>Save changes</span></>
        )}
      </button>
    </div>
  )
}

// ─── Timezone-aware next run calculation ──────────────────────────────────────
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

// ─── Main ─────────────────────────────────────────────────────────────────────
function SettingsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [tab, setTab] = useState('profile')
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)

  // Profile
  const [fullName, setFullName] = useState('')
  const [niche, setNiche] = useState('')
  const [customNiche, setCustomNiche] = useState('')
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileSaved, setProfileSaved] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)

  // Voice
  const [voiceId, setVoiceId] = useState(VOICES[0].id)
  const [voiceSaving, setVoiceSaving] = useState(false)
  const [voiceSaved, setVoiceSaved] = useState(false)

  // Avatar
  const [avatarId, setAvatarId] = useState(AVATARS[0].id)
  const [avatarSaving, setAvatarSaving] = useState(false)
  const [avatarSaved, setAvatarSaved] = useState(false)

  // Schedule
  const [scheduleId, setScheduleId] = useState<string | null>(null)
  const [plan, setPlan] = useState('growth')
  const [runTime, setRunTime] = useState('09:00')
  const [timezone, setTimezone] = useState('UTC')
  const [scheduleSaving, setScheduleSaving] = useState(false)
  const [scheduleSaved, setScheduleSaved] = useState(false)

  // Account
  const [userEmail, setUserEmail] = useState('')
  const [signingOut, setSigningOut] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(false)
  const [youtubeConnected, setYoutubeConnected] = useState(false)
  const [instagramConnected, setInstagramConnected] = useState(false)
  const [instagramUsername, setInstagramUsername] = useState<string | null>(null)

  const load = useCallback(async () => {
    const sb = getSupabase()
    const { data: { user } } = await sb.auth.getUser()
    if (!user) { router.push('/auth'); return }
    setUserId(user.id)
    setUserEmail(user.email ?? '')

    const [{ data: prof }, { data: sched }, { data: ytToken }, { data: igToken }] = await Promise.all([
      sb.from('profiles').select('*').eq('id', user.id).single(),
      sb.from('schedules').select('*').eq('user_id', user.id).single(),
      sb.from('youtube_tokens').select('id').eq('user_id', user.id).single(),
      sb.from('instagram_tokens').select('id, instagram_username').eq('user_id', user.id).single(),
    ])

    if (prof) {
      setFullName(prof.full_name ?? '')
      const isPreset = NICHES.includes(prof.niche ?? '')
      if (isPreset) { setNiche(prof.niche ?? '') }
      else { setCustomNiche(prof.niche ?? '') }
      if (prof.elevenlabs_voice_id) setVoiceId(prof.elevenlabs_voice_id)
      if (prof.heygen_avatar_id) setAvatarId(prof.heygen_avatar_id)
    }
    if (sched) {
      setScheduleId(sched.id)
      setPlan(sched.plan)
      setRunTime(sched.run_time?.slice(0, 5) ?? '09:00')
      setTimezone(sched.timezone)
    }
    setYoutubeConnected(!!ytToken)
    setInstagramConnected(!!igToken)
    setInstagramUsername(igToken?.instagram_username ?? null)
    setLoading(false)
  }, [router])

  useEffect(() => { load() }, [load])

  // Sync tab from URL searchParams
  useEffect(() => {
    const yt = searchParams.get('youtube')
    const urlTab = searchParams.get('tab')
    if (yt === 'connected') { setYoutubeConnected(true); setTab('account') }
    else if (yt === 'error') { setTab('account') }
    else if (urlTab && VALID_TABS.includes(urlTab)) { setTab(urlTab) }
  }, [searchParams])

  async function saveProfile() {
    if (!userId) return
    setProfileSaving(true); setProfileError(null)
    const finalNiche = niche || customNiche
    const { error } = await getSupabase().from('profiles').update({
      full_name: fullName || null,
      niche: finalNiche || null,
    }).eq('id', userId)
    setProfileSaving(false)
    if (error) { setProfileError(error.message); toast.error('Failed to save profile') }
    else { setProfileSaved(true); setTimeout(() => setProfileSaved(false), 2500); toast.success('Profile saved') }
  }

  async function saveVoice() {
    if (!userId) return
    setVoiceSaving(true)
    const { error } = await getSupabase().from('profiles').update({ elevenlabs_voice_id: voiceId }).eq('id', userId)
    setVoiceSaving(false)
    if (error) toast.error('Failed to save voice')
    else { setVoiceSaved(true); setTimeout(() => setVoiceSaved(false), 2500); toast.success('Voice saved') }
  }

  async function saveAvatar() {
    if (!userId) return
    setAvatarSaving(true)
    const { error } = await getSupabase().from('profiles').update({ heygen_avatar_id: avatarId }).eq('id', userId)
    setAvatarSaving(false)
    if (error) toast.error('Failed to save avatar')
    else { setAvatarSaved(true); setTimeout(() => setAvatarSaved(false), 2500); toast.success('Avatar saved') }
  }

  async function saveSchedule() {
    if (!userId) return
    setScheduleSaving(true)
    const selectedPlan = PLANS.find(p => p.id === plan)!
    const now = new Date()
    const nextRun = calcNextRun(runTime, timezone, selectedPlan.days, now)

    if (scheduleId) {
      await getSupabase().from('schedules').update({
        plan, videos_per_week: selectedPlan.videos,
        run_days: selectedPlan.days, run_time: runTime,
        timezone, next_run: nextRun.toISOString(),
      }).eq('id', scheduleId)
    } else {
      const { data } = await getSupabase().from('schedules').insert({
        user_id: userId, plan, videos_per_week: selectedPlan.videos,
        run_days: selectedPlan.days, run_time: runTime,
        timezone, active: true, next_run: nextRun.toISOString(),
      }).select().single()
      if (data) setScheduleId(data.id)
    }
    setScheduleSaving(false); setScheduleSaved(true); setTimeout(() => setScheduleSaved(false), 2500); toast.success('Schedule saved')
  }

  async function signOut() {
    setSigningOut(true)
    await getSupabase().auth.signOut()
    router.push('/')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 size={24} className="animate-spin" style={{ color: '#8B5CF6' }} />
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-lg font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>Settings</h1>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Manage your profile, voice, avatar, and schedule</p>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18 }}
        >

          {/* ── Profile ── */}
          {tab === 'profile' && (
            <div className="glass p-6 space-y-6">
              <div>
                <h2 className="text-base font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>Profile</h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Your name and content niche</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Display name</label>
                  <input
                    className="input-dark"
                    placeholder="Your name"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Niche</label>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {NICHES.map(n => (
                      <button
                        key={n}
                        onClick={() => { setNiche(n); setCustomNiche('') }}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                        style={niche === n ? {
                          background: 'rgba(139,92,246,0.15)',
                          border: '1px solid rgba(139,92,246,0.4)',
                          color: '#C4B5FD',
                        } : {
                          background: 'rgba(255,255,255,0.04)',
                          border: '1px solid var(--border)',
                          color: 'var(--text-secondary)',
                        }}
                      >{n}</button>
                    ))}
                  </div>
                  <input
                    className="input-dark"
                    placeholder="Or type a custom niche…"
                    value={customNiche}
                    onChange={e => { setCustomNiche(e.target.value); setNiche('') }}
                  />
                </div>
              </div>

              {profileError && (
                <p className="text-xs text-red-400 flex items-center gap-1.5">
                  <AlertCircle size={12} />{profileError}
                </p>
              )}
              <SaveBar saving={profileSaving} saved={profileSaved} onSave={saveProfile} />
            </div>
          )}

          {/* ── Voice ── */}
          {tab === 'voice' && (
            <div className="glass p-6 space-y-6">
              <div>
                <h2 className="text-base font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>Voice</h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>The voice used for your videos</p>
              </div>

              <div className="space-y-2">
                {['male', 'female'].map(gender => (
                  <div key={gender}>
                    <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>{gender}</p>
                    <div className="space-y-2">
                      {VOICES.filter(v => v.gender === gender).map(v => (
                        <button
                          key={v.id}
                          onClick={() => setVoiceId(v.id)}
                          className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-left transition-all"
                          style={voiceId === v.id ? {
                            background: 'rgba(139,92,246,0.1)',
                            border: '1px solid rgba(139,92,246,0.35)',
                          } : {
                            background: 'rgba(255,255,255,0.02)',
                            border: '1px solid var(--border)',
                          }}
                        >
                          <div>
                            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{v.name}</p>
                            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{v.desc}</p>
                          </div>
                          {voiceId === v.id && (
                            <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: '#8B5CF6' }}>
                              <Check size={11} className="text-white" />
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <SaveBar saving={voiceSaving} saved={voiceSaved} onSave={saveVoice} />
            </div>
          )}

          {/* ── Avatar ── */}
          {tab === 'avatar' && (
            <div className="glass p-6 space-y-6">
              <div>
                <h2 className="text-base font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>Avatar</h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>The avatar that appears in your videos</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {AVATARS.map(a => (
                  <button
                    key={a.id}
                    onClick={() => setAvatarId(a.id)}
                    className="relative rounded-2xl overflow-hidden transition-all text-left"
                    style={avatarId === a.id ? {
                      border: '2px solid #8B5CF6',
                      boxShadow: '0 0 20px rgba(139,92,246,0.25)',
                    } : {
                      border: '2px solid var(--border)',
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={a.preview} alt={a.name} className="w-full aspect-[3/4] object-cover" />
                    <div className="p-3" style={{ background: 'rgba(6,6,10,0.9)' }}>
                      <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{a.name}</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{a.style}</p>
                    </div>
                    {avatarId === a.id && (
                      <div className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center"
                        style={{ background: '#8B5CF6' }}>
                        <Check size={12} className="text-white" />
                      </div>
                    )}
                  </button>
                ))}
              </div>

              <SaveBar saving={avatarSaving} saved={avatarSaved} onSave={saveAvatar} />
            </div>
          )}

          {/* ── Schedule ── */}
          {tab === 'schedule' && (
            <div className="glass p-6 space-y-6">
              <div>
                <h2 className="text-base font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>Schedule</h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>How often and when videos are published</p>
              </div>

              <div>
                <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Plan</label>
                <div className="space-y-2">
                  {PLANS.map(p => {
                    const Icon = p.icon
                    const active = plan === p.id
                    return (
                      <button
                        key={p.id}
                        onClick={() => setPlan(p.id)}
                        className="w-full flex items-center gap-4 px-4 py-3.5 rounded-xl text-left transition-all"
                        style={active ? {
                          background: `${p.color}10`,
                          border: `1px solid ${p.color}35`,
                        } : {
                          background: 'rgba(255,255,255,0.02)',
                          border: '1px solid var(--border)',
                        }}
                      >
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                          style={{ background: `${p.color}15` }}>
                          <Icon size={16} style={{ color: p.color }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{p.name}</p>
                            {'popular' in p && p.popular && (
                              <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                                style={{ background: 'rgba(139,92,246,0.15)', color: '#C4B5FD', border: '1px solid rgba(139,92,246,0.2)' }}>
                                Popular
                              </span>
                            )}
                          </div>
                          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{p.label} · {p.desc}</p>
                        </div>
                        {active && (
                          <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                            style={{ background: p.color }}>
                            <Check size={10} className="text-white" />
                          </div>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Publish time</label>
                  <input
                    type="time"
                    className="input-dark"
                    value={runTime}
                    onChange={e => setRunTime(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Timezone</label>
                  <div className="relative">
                    <select
                      className="input-dark appearance-none pr-8"
                      value={timezone}
                      onChange={e => setTimezone(e.target.value)}
                    >
                      {TIMEZONES.map(tz => (
                        <option key={tz} value={tz}>{tz}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                  </div>
                </div>
              </div>

              <SaveBar saving={scheduleSaving} saved={scheduleSaved} onSave={saveSchedule} />
            </div>
          )}

          {/* ── Account ── */}
          {tab === 'account' && (
            <div className="space-y-4">
              <div className="glass p-6 space-y-4">
                <div>
                  <h2 className="text-base font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>Account</h2>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Your account details</p>
                </div>
                <div className="flex items-center justify-between py-3 border-t" style={{ borderColor: 'var(--border)' }}>
                  <div>
                    <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Email</p>
                    <p className="text-sm mt-0.5" style={{ color: 'var(--text-primary)' }}>{userEmail}</p>
                  </div>
                </div>
                {/* YouTube connection */}
                <div className="flex items-center justify-between py-3 border-t" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex items-center gap-2.5">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill={youtubeConnected ? '#EF4444' : 'var(--text-muted)'}>
                      <path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.54 3.5 12 3.5 12 3.5s-7.54 0-9.38.55A3.02 3.02 0 0 0 .5 6.19C0 8.04 0 12 0 12s0 3.96.5 5.81a3.02 3.02 0 0 0 2.12 2.14C4.46 20.5 12 20.5 12 20.5s7.54 0 9.38-.55a3.02 3.02 0 0 0 2.12-2.14C24 15.96 24 12 24 12s0-3.96-.5-5.81zM9.75 15.5v-7l6.5 3.5-6.5 3.5z"/>
                    </svg>
                    <div>
                      <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>YouTube</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {youtubeConnected ? 'Connected — videos will auto-publish' : 'Not connected — videos won\'t upload'}
                      </p>
                    </div>
                  </div>
                  {youtubeConnected ? (
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full"
                        style={{ background: 'rgba(16,185,129,0.1)', color: '#34D399', border: '1px solid rgba(16,185,129,0.2)' }}>
                        <Check size={11} /> Connected
                      </span>
                      <a href="/api/auth/youtube"
                        className="text-xs px-2.5 py-1 rounded-lg font-medium transition-all"
                        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                        Reconnect
                      </a>
                    </div>
                  ) : (
                    <a href="/api/auth/youtube"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-all"
                      style={{ background: 'linear-gradient(135deg, #DC2626, #B91C1C)' }}>
                      Connect
                    </a>
                  )}
                </div>

                {/* Instagram connection */}
                <div className="flex items-center justify-between py-3 border-t" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex items-center gap-2.5">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={instagramConnected ? '#E1306C' : 'var(--text-muted)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                      <circle cx="12" cy="12" r="4.5"/>
                      <circle cx="17.5" cy="6.5" r="1" fill={instagramConnected ? '#E1306C' : 'var(--text-muted)'} stroke="none"/>
                    </svg>
                    <div>
                      <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Instagram</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {instagramConnected
                          ? `Connected${instagramUsername ? ` — @${instagramUsername}` : ' — Reels will auto-publish'}`
                          : 'Not connected — Reels won\'t upload'}
                      </p>
                    </div>
                  </div>
                  {instagramConnected ? (
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full"
                        style={{ background: 'rgba(16,185,129,0.1)', color: '#34D399', border: '1px solid rgba(16,185,129,0.2)' }}>
                        <Check size={11} /> Connected
                      </span>
                      <a href="/api/auth/instagram"
                        className="text-xs px-2.5 py-1 rounded-lg font-medium transition-all"
                        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                        Reconnect
                      </a>
                    </div>
                  ) : (
                    <a href="/api/auth/instagram"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-all"
                      style={{ background: 'linear-gradient(135deg, #E1306C, #833AB4)' }}>
                      Connect
                    </a>
                  )}
                </div>

                <button
                  onClick={signOut}
                  disabled={signingOut}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
                >
                  {signingOut ? <Loader2 size={14} className="animate-spin" /> : <LogOut size={14} />}
                  Sign out
                </button>
              </div>

              {/* Danger zone */}
              <div className="glass p-6 space-y-4" style={{ borderColor: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.15)' }}>
                <div>
                  <h3 className="text-sm font-semibold" style={{ color: '#FCA5A5' }}>Danger zone</h3>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>These actions are permanent and cannot be undone.</p>
                </div>
                {!deleteConfirm ? (
                  <button
                    onClick={() => setDeleteConfirm(true)}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all"
                    style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#FCA5A5' }}
                  >
                    <Trash2 size={14} /> Delete my account
                  </button>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm" style={{ color: '#FCA5A5' }}>
                      Are you sure? All your videos, schedule, and profile data will be permanently deleted.
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setDeleteConfirm(false)}
                        className="flex-1 py-2 rounded-xl text-sm font-medium transition-all"
                        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
                      >
                        Cancel
                      </button>
                      <button
                        className="flex-1 py-2 rounded-xl text-sm font-semibold transition-all"
                        style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', color: '#EF4444' }}
                        onClick={async () => {
                          const res = await fetch('/api/account/delete', { method: 'DELETE' })
                          if (res.ok) {
                            await getSupabase().auth.signOut()
                            router.push('/')
                          }
                        }}
                      >
                        Yes, delete everything
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Legal */}
              <div className="glass p-5">
                <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>Legal</p>
                <div className="space-y-1">
                  <Link
                    href="/privacy"
                    target="_blank"
                    className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-all hover:bg-white/5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Privacy Policy
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>↗</span>
                  </Link>
                  <Link
                    href="/terms"
                    target="_blank"
                    className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-all hover:bg-white/5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Terms of Use
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>↗</span>
                  </Link>
                </div>
              </div>
            </div>
          )}

        </motion.div>
      </AnimatePresence>
    </div>
  )
}

export default function SettingsPageWrapper() {
  return (
    <Suspense>
      <SettingsPage />
    </Suspense>
  )
}
