'use client'
import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Sparkles, Lock, Eye, EyeOff, ArrowRight, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import Link from 'next/link'
import { getSupabase } from '@/lib/supabase'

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

export default function ResetPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { score, label, color } = useMemo(() => getStrength(password), [password])

  async function handleReset(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return }
    setLoading(true); setError(null)
    const { error } = await getSupabase().auth.updateUser({ password })
    setLoading(false)
    if (error) setError(error.message)
    else setDone(true)
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden px-4"
      style={{ background: 'var(--bg-primary)' }}>

      <div className="orb orb-purple" style={{ width: 500, height: 500, top: '-20%', left: '-15%', opacity: 0.4 }} />
      <div className="orb orb-cyan" style={{ width: 400, height: 400, bottom: '-15%', right: '-10%', opacity: 0.3, animationDelay: '4s' }} />
      <div className="absolute inset-0 grid-bg opacity-25 pointer-events-none" />

      <div className="absolute top-6 left-8 z-10">
        <Link href="/" className="flex items-center gap-2">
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

          {done ? (
            <div className="text-center py-4">
              <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-5"
                style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)' }}>
                <CheckCircle2 size={26} style={{ color: '#10B981' }} />
              </div>
              <h1 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Password updated</h1>
              <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                Your password has been changed. You can now sign in.
              </p>
              <button
                onClick={() => router.push('/auth')}
                className="btn-primary w-full py-3 flex items-center justify-center gap-2 text-sm font-semibold"
              >
                Go to Sign In <ArrowRight size={14} />
              </button>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold mb-1 tracking-tight" style={{ color: 'var(--text-primary)' }}>
                Set new password
              </h1>
              <p className="text-sm mb-7" style={{ color: 'var(--text-secondary)' }}>
                Choose a strong password for your account.
              </p>

              {error && (
                <div className="flex items-center gap-3 px-4 py-3 rounded-xl mb-5 text-sm"
                  style={{ background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.2)', color: '#FCA5A5' }}>
                  <AlertCircle size={15} className="flex-shrink-0" />{error}
                </div>
              )}

              <form onSubmit={handleReset} className="space-y-4">
                <div>
                  <div className="relative">
                    <Lock size={15} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                    <input
                      type={showPass ? 'text' : 'password'}
                      placeholder="New password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      autoFocus
                      className="input-dark pl-10 pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      className="absolute right-4 top-1/2 -translate-y-1/2"
                      style={{ color: 'var(--text-muted)' }}
                      tabIndex={-1}
                    >
                      {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {password && (
                    <div className="space-y-1.5 mt-2">
                      <div className="flex gap-1">
                        {[1, 2, 3, 4].map(i => (
                          <div key={i} className="h-1 flex-1 rounded-full transition-all duration-300"
                            style={{ background: i <= score ? color : 'rgba(255,255,255,0.08)' }} />
                        ))}
                      </div>
                      {label && <p className="text-xs font-medium" style={{ color }}>{label} password</p>}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading || password.length < 8}
                  className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 text-sm font-semibold"
                  style={{ opacity: password.length >= 8 ? 1 : 0.5 }}
                >
                  {loading
                    ? <><Loader2 size={15} className="animate-spin" /><span>Updating…</span></>
                    : <><span>Update password</span><ArrowRight size={15} /></>
                  }
                </button>
              </form>
            </>
          )}
        </div>
      </motion.div>
    </div>
  )
}
