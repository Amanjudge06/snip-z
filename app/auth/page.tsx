/* eslint-disable react/no-unescaped-entities */
'use client'
import { useState, useEffect, Suspense, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, Mail, Lock, User, Eye, EyeOff, ArrowRight, AlertCircle, Loader2, CheckCircle2, Check } from 'lucide-react'
import { getSupabase } from '@/lib/supabase'

// ─── Password strength ────────────────────────────────────────────────────────
function getStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: '', color: '' }
  let score = 0
  if (pw.length >= 8) score++
  if (pw.length >= 12) score++
  if (/[0-9]/.test(pw)) score++
  if (/[^a-zA-Z0-9]/.test(pw)) score++
  const levels = [
    { score: 0, label: '',        color: '' },
    { score: 1, label: 'Weak',   color: '#EF4444' },
    { score: 2, label: 'Fair',   color: '#F59E0B' },
    { score: 3, label: 'Good',   color: '#06B6D4' },
    { score: 4, label: 'Strong', color: '#10B981' },
  ]
  return levels[score] ?? levels[4]
}

function PasswordStrength({ password }: { password: string }) {
  const { score, label, color } = useMemo(() => getStrength(password), [password])
  if (!password) return null
  return (
    <div className="space-y-1.5 mt-1">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map(i => (
          <div
            key={i}
            className="h-1 flex-1 rounded-full transition-all duration-300"
            style={{ background: i <= score ? color : 'rgba(255,255,255,0.08)' }}
          />
        ))}
      </div>
      {label && (
        <p className="text-xs font-medium" style={{ color }}>{label} password</p>
      )}
    </div>
  )
}

// ─── Error mapping ────────────────────────────────────────────────────────────
function friendlyError(msg: string): string {
  if (msg.includes('Invalid login credentials')) return 'Incorrect email or password.'
  if (msg.includes('Email not confirmed')) return 'Please confirm your email before signing in.'
  if (msg.includes('User already registered')) return 'An account with this email already exists. Sign in instead.'
  if (msg.includes('Password should be at least')) return 'Password must be at least 8 characters.'
  if (msg.includes('Unable to validate email')) return 'Please enter a valid email address.'
  if (msg.includes('rate limit') || msg.includes('too many')) return 'Too many attempts. Please wait a moment and try again.'
  if (msg.includes('network') || msg.includes('fetch')) return 'Network error. Check your connection and try again.'
  return msg
}

// ─── Forgot password ──────────────────────────────────────────────────────────
function ForgotPasswordModal({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function send() {
    if (!email) return
    setLoading(true); setError(null)
    const { error } = await getSupabase().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset`,
    })
    setLoading(false)
    if (error) setError(friendlyError(error.message))
    else setSent(true)
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: 'rgba(6,6,10,0.85)', backdropFilter: 'blur(12px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.97 }}
        transition={{ duration: 0.22 }}
        className="glass p-7 w-full max-w-sm"
        style={{ boxShadow: '0 40px 100px rgba(0,0,0,0.7)' }}
      >
        {!sent ? (
          <>
            <h2 className="text-lg font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Reset password</h2>
            <p className="text-sm mb-5" style={{ color: 'var(--text-muted)' }}>
              Enter your email and we'll send a reset link.
            </p>
            <div className="relative mb-3">
              <Mail size={15} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={e => setEmail(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && send()}
                className="input-dark pl-10"
                autoFocus
              />
            </div>
            {error && (
              <p className="text-xs text-red-400 flex items-center gap-1.5 mb-3">
                <AlertCircle size={12} />{error}
              </p>
            )}
            <div className="flex gap-2">
              <button
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl text-sm font-medium transition-all"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
              >
                Cancel
              </button>
              <button
                onClick={send}
                disabled={loading || !email}
                className="flex-1 btn-primary flex items-center justify-center gap-2 py-2.5 text-sm"
              >
                {loading ? <Loader2 size={14} className="animate-spin" /> : 'Send link'}
              </button>
            </div>
          </>
        ) : (
          <div className="text-center py-2">
            <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)' }}>
              <CheckCircle2 size={22} style={{ color: '#10B981' }} />
            </div>
            <h2 className="text-base font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Check your inbox</h2>
            <p className="text-sm mb-5" style={{ color: 'var(--text-muted)' }}>
              We sent a reset link to <strong style={{ color: 'var(--text-secondary)' }}>{email}</strong>
            </p>
            <button onClick={onClose} className="btn-primary px-6 py-2.5 text-sm w-full">Done</button>
          </div>
        )}
      </motion.div>
    </motion.div>
  )
}

// ─── Main form ────────────────────────────────────────────────────────────────
function AuthForm() {
  const router = useRouter()
  const params = useSearchParams()
  const [mode, setMode] = useState<'signin' | 'signup'>(
    params.get('mode') === 'signup' ? 'signup' : 'signin'
  )
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [showReset, setShowReset] = useState(false)

  useEffect(() => {
    setError(null)
    setSuccess(null)
    setPassword('')
    setShowPass(false)
  }, [mode])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const sb = getSupabase()

    try {
      if (mode === 'signup') {
        const { error } = await sb.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName } },
        })
        if (error) throw error
        setSuccess('Account created! Check your email to confirm, then sign in.')
      } else {
        const { error } = await sb.auth.signInWithPassword({ email, password })
        if (error) throw error
        router.push('/dashboard')
        router.refresh()
      }
    } catch (err: unknown) {
      setError(friendlyError(err instanceof Error ? err.message : 'Something went wrong'))
    } finally {
      setLoading(false)
    }
  }

  const canSubmit = mode === 'signin'
    ? email && password.length >= 8
    : email && password.length >= 8 && fullName.trim().length > 0

  return (
    <>
      <AnimatePresence>
        {showReset && <ForgotPasswordModal onClose={() => setShowReset(false)} />}
      </AnimatePresence>

      <div className="relative min-h-screen flex items-center justify-center overflow-hidden px-4"
        style={{ background: 'var(--bg-primary)' }}>

        {/* Background */}
        <div className="orb orb-purple" style={{ width: 560, height: 560, top: '-20%', left: '-15%', opacity: 0.45 }} />
        <div className="orb orb-cyan" style={{ width: 440, height: 440, bottom: '-15%', right: '-10%', opacity: 0.35, animationDelay: '4s' }} />
        <div className="absolute inset-0 grid-bg opacity-25 pointer-events-none" />

        {/* Logo top-left */}
        <div className="absolute top-6 left-8 z-10">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #7C3AED, #6366F1)' }}>
              <Sparkles size={14} className="text-white" />
            </div>
            <span className="text-sm font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>Snip-Z</span>
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full max-w-md"
        >
          <div className="glass p-8 md:p-10"
            style={{ boxShadow: '0 40px 100px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.06)' }}>

            {/* Mode toggle */}
            <div className="flex rounded-xl p-1 mb-8"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }}>
              {(['signin', 'signup'] as const).map(m => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className="flex-1 py-2 text-sm font-semibold rounded-lg transition-all duration-200"
                  style={mode === m ? {
                    background: 'linear-gradient(135deg, #7C3AED, #6366F1)',
                    color: 'white',
                    boxShadow: '0 4px 16px rgba(124,58,237,0.35)',
                  } : { color: 'var(--text-muted)' }}
                >
                  {m === 'signin' ? 'Sign In' : 'Sign Up'}
                </button>
              ))}
            </div>

            {/* Heading */}
            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                <h1 className="text-2xl font-bold mb-1 tracking-tight" style={{ color: 'var(--text-primary)' }}>
                  {mode === 'signin' ? 'Welcome back' : 'Create your account'}
                </h1>
                <p className="text-sm mb-7" style={{ color: 'var(--text-secondary)' }}>
                  {mode === 'signin'
                    ? 'Sign in to your video automation studio.'
                    : 'Start creating AI-powered videos in minutes.'}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Alerts */}
            <AnimatePresence mode="wait">
              {error && (
                <motion.div
                  key="error"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="flex items-start gap-3 px-4 py-3 rounded-xl mb-5 text-sm"
                  style={{ background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.2)', color: '#FCA5A5' }}
                >
                  <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </motion.div>
              )}
              {success && (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="flex items-start gap-3 px-4 py-3 rounded-xl mb-5 text-sm"
                  style={{ background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.2)', color: '#34D399' }}
                >
                  <CheckCircle2 size={15} className="flex-shrink-0 mt-0.5" />
                  <span>{success}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <AnimatePresence>
                {mode === 'signup' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="relative">
                      <User size={15} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                      <input
                        type="text"
                        placeholder="Full name"
                        value={fullName}
                        onChange={e => setFullName(e.target.value)}
                        required
                        autoComplete="name"
                        className="input-dark pl-10"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="relative">
                <Mail size={15} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                <input
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  className="input-dark pl-10"
                />
              </div>

              <div>
                <div className="relative">
                  <Lock size={15} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                  <input
                    type={showPass ? 'text' : 'password'}
                    placeholder="Password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    minLength={8}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    className="input-dark pl-10 pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 transition-colors"
                    style={{ color: 'var(--text-muted)' }}
                    tabIndex={-1}
                  >
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {mode === 'signup' && <PasswordStrength password={password} />}
              </div>

              {/* Forgot password */}
              {mode === 'signin' && (
                <div className="flex justify-end -mt-1">
                  <button
                    type="button"
                    onClick={() => setShowReset(true)}
                    className="text-xs transition-colors"
                    style={{ color: 'var(--text-muted)' }}
                    onMouseOver={e => (e.currentTarget.style.color = '#A78BFA')}
                    onMouseOut={e => (e.currentTarget.style.color = 'var(--text-muted)')}
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {mode === 'signup' && password && (
                <div className="space-y-1.5 pt-0.5">
                  {[
                    { met: password.length >= 8,          label: 'At least 8 characters' },
                    { met: /[0-9]/.test(password),        label: 'Contains a number' },
                    { met: /[^a-zA-Z0-9]/.test(password), label: 'Contains a symbol' },
                  ].map(({ met, label }) => (
                    <div key={label} className="flex items-center gap-2">
                      <Check size={12} className="flex-shrink-0" style={{ color: met ? '#10B981' : 'rgba(255,255,255,0.18)' }} />
                      <span className="text-xs" style={{ color: met ? 'var(--text-secondary)' : 'var(--text-muted)' }}>{label}</span>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !canSubmit}
                className="btn-primary w-full py-3.5 mt-1 flex items-center justify-center gap-2 text-sm font-semibold"
                style={{ opacity: canSubmit ? 1 : 0.5 }}
              >
                {loading
                  ? <><Loader2 size={15} className="animate-spin" /><span>Please wait…</span></>
                  : <><span>{mode === 'signin' ? 'Sign In' : 'Create Account'}</span><ArrowRight size={15} /></>
                }
              </button>
            </form>

            <p className="text-center text-xs mt-6" style={{ color: 'var(--text-muted)' }}>
              By continuing, you agree to our{' '}
              <span className="cursor-pointer transition-colors" style={{ color: '#A78BFA' }}>Terms of Service</span>
              {' '}and{' '}
              <span className="cursor-pointer transition-colors" style={{ color: '#A78BFA' }}>Privacy Policy</span>.
            </p>
          </div>
        </motion.div>
      </div>
    </>
  )
}

export default function AuthPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-primary)' }}>
        <Loader2 size={24} className="animate-spin" style={{ color: '#8B5CF6' }} />
      </div>
    }>
      <AuthForm />
    </Suspense>
  )
}
