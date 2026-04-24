'use client'
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { motion, useScroll, useTransform } from 'framer-motion'
import { Sparkles, Search, Mic, Video, Upload, ArrowRight, Zap, Shield, Globe, TrendingUp } from 'lucide-react'
import TiltCard from '@/components/TiltCard'

const PIPELINE_STEPS = [
  { icon: Search,   label: 'Trend Research', desc: 'AI scans your niche for what\'s viral right now',    color: '#06B6D4' },
  { icon: Sparkles, label: 'Script Writing',  desc: 'High-retention script crafted in seconds',           color: '#8B5CF6' },
  { icon: Mic,      label: 'Voice Clone',     desc: 'Your voice cloned and narrated automatically',       color: '#EC4899' },
  { icon: Video,    label: 'Avatar Video',    desc: 'A lifelike avatar rendered speaking your words',     color: '#F59E0B' },
  { icon: Upload,   label: 'Auto-Publish',    desc: 'SEO-optimised upload straight to YouTube',           color: '#10B981' },
]

const FEATURES = [
  { icon: Zap,        title: 'Fully Automated',   desc: 'From trending topic to live video in under 10 minutes. Zero editing, zero recording.' },
  { icon: Shield,     title: 'Your Identity',      desc: 'Clone your voice and face once. Every video sounds and looks exactly like you.' },
  { icon: Globe,      title: 'Trend-Led Content',  desc: 'Real-time niche research so every video targets what audiences want right now.' },
  { icon: TrendingUp, title: 'Compound Growth',    desc: 'More videos, more impressions. The automation flywheel works while you sleep.' },
]

const STATS = [
  { value: '< 10 min', label: 'Video to publish' },
  { value: '60 sec',   label: 'Short-form format' },
  { value: 'Full-Stack', label: 'AI automation' },
  { value: '∞',        label: 'Scale potential' },
]

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

const fadeUp = {
  hidden: { opacity: 0, y: 32 },
  show:   { opacity: 1, y: 0,  transition: { duration: 0.6, ease: EASE } },
}

const stagger = (delay = 0) => ({
  hidden: { opacity: 0, y: 24 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.5, delay, ease: EASE } },
})

export default function LandingPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const heroRef = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const heroY = useTransform(scrollYProgress, [0, 1], ['0%', '25%'])
  const heroOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animId: number
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight }
    resize()
    window.addEventListener('resize', resize)

    const particles = Array.from({ length: 80 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.8 + 0.2,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      opacity: Math.random() * 0.45 + 0.05,
      hue: Math.random() > 0.5 ? '139, 92, 246' : '6, 182, 212',
    }))

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy
        if (p.x < 0) p.x = canvas.width
        if (p.x > canvas.width) p.x = 0
        if (p.y < 0) p.y = canvas.height
        if (p.y > canvas.height) p.y = 0
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${p.hue}, ${p.opacity})`
        ctx.fill()
      })
      animId = requestAnimationFrame(draw)
    }
    draw()
    return () => { cancelAnimationFrame(animId); window.removeEventListener('resize', resize) }
  }, [])

  return (
    <div className="relative min-h-screen overflow-hidden" style={{ background: 'var(--bg-primary)' }}>

      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none" style={{ opacity: 0.55 }} aria-hidden="true" />

      <div className="orb orb-purple" style={{ width: 700, height: 700, top: '-20%', left: '-12%', opacity: 0.5 }} aria-hidden="true" />
      <div className="orb orb-cyan"   style={{ width: 500, height: 500, bottom: '-8%', right: '-6%', opacity: 0.4, animationDelay: '3s' }} aria-hidden="true" />
      <div className="orb orb-pink"   style={{ width: 400, height: 400, top: '55%', left: '38%', opacity: 0.25, animationDelay: '6s' }} aria-hidden="true" />
      <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" aria-hidden="true" />

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-8 py-6 max-w-7xl mx-auto" role="navigation" aria-label="Main navigation">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #7C3AED, #6366F1)' }} aria-hidden="true">
            <Sparkles size={16} className="text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>Snip-Z</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/auth" className="btn-ghost text-sm px-5 py-2.5">Sign in</Link>
          <Link href="/auth?mode=signup" className="btn-primary text-sm px-5 py-2.5">
            <span>Get started free</span>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <motion.section
        ref={heroRef}
        style={{ y: heroY, opacity: heroOpacity }}
        className="relative z-10 flex flex-col items-center text-center px-6 pt-20 pb-28"
        aria-label="Hero"
      >
        <motion.div
          variants={stagger(0)}
          initial="hidden" animate="show"
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold mb-8"
          style={{ background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.3)', color: '#C4B5FD' }}
        >
          <Zap size={12} aria-hidden="true" />
          Fully automated AI video pipeline
        </motion.div>

        <motion.h1
          variants={stagger(0.08)}
          initial="hidden" animate="show"
          className="text-6xl md:text-8xl font-bold leading-none mb-6 tracking-tightest"
          style={{ color: 'var(--text-primary)' }}
        >
          Your niche.
          <br />
          <span className="gradient-text">Your face.</span>
          <br />
          On autopilot.
        </motion.h1>

        <motion.p
          variants={stagger(0.16)}
          initial="hidden" animate="show"
          className="text-lg md:text-xl max-w-2xl leading-relaxed mb-12"
          style={{ color: 'var(--text-secondary)' }}
        >
          Snip-Z researches trends, writes scripts, clones your voice, renders your avatar,
          and publishes to YouTube — fully automated, every single day.
        </motion.p>

        <motion.div
          variants={stagger(0.24)}
          initial="hidden" animate="show"
          className="flex items-center gap-4 flex-wrap justify-center"
        >
          <Link href="/auth?mode=signup" className="btn-primary text-base px-8 py-4 flex items-center gap-2">
            <span>Start creating free</span>
            <ArrowRight size={16} className="relative z-10" aria-hidden="true" />
          </Link>
          <Link href="/auth" className="btn-ghost text-base px-8 py-4">Sign in</Link>
        </motion.div>

        {/* Trust line */}
        <motion.p
          variants={stagger(0.32)}
          initial="hidden" animate="show"
          className="mt-6 text-xs"
          style={{ color: 'var(--text-muted)' }}
        >
          No credit card required · Cancel anytime
        </motion.p>
      </motion.section>

      {/* Stats bar */}
      <section className="relative z-10 max-w-4xl mx-auto px-6 pb-20" aria-label="Key stats">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-80px' }}
          className="grid grid-cols-2 md:grid-cols-4 gap-px overflow-hidden rounded-2xl"
          style={{ border: '1px solid var(--border)', background: 'var(--border)' }}
        >
          {STATS.map(stat => (
            <div key={stat.label} className="flex flex-col items-center justify-center py-6 px-4 text-center"
              style={{ background: 'var(--bg-secondary)' }}>
              <p className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>{stat.value}</p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{stat.label}</p>
            </div>
          ))}
        </motion.div>
      </section>

      {/* Pipeline visual */}
      <section className="relative z-10 max-w-5xl mx-auto px-6 pb-32" aria-label="How it works">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-80px' }}
          className="text-center mb-12"
        >
          <p className="text-xs font-semibold tracking-widest uppercase mb-3" style={{ color: '#8B5CF6' }}>How it works</p>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tightest" style={{ color: 'var(--text-primary)' }}>
            Five steps. Zero effort.
          </h2>
        </motion.div>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-80px' }}
          className="glass p-8 md:p-12 light-border"
          style={{ boxShadow: '0 40px 120px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.04)' }}
        >
          <div className="flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-0">
            {PIPELINE_STEPS.map((step, i) => (
              <div key={step.label} className="flex md:flex-col items-center md:flex-1 gap-4 md:gap-0">
                <div className="flex md:flex-col items-center md:items-center gap-4 md:gap-3 w-full md:text-center">
                  <motion.div
                    initial={{ scale: 0.7, opacity: 0 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1, duration: 0.4, ease: EASE }}
                    className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
                    style={{ background: `${step.color}18`, border: `1px solid ${step.color}35` }}
                    aria-hidden="true"
                  >
                    <step.icon size={20} style={{ color: step.color }} />
                  </motion.div>
                  <div className="md:mt-3">
                    <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{step.label}</p>
                    <p className="text-xs mt-1 hidden md:block" style={{ color: 'var(--text-muted)' }}>{step.desc}</p>
                  </div>
                </div>
                {i < PIPELINE_STEPS.length - 1 && (
                  <motion.div
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 + 0.2, duration: 0.5 }}
                    className="hidden md:block flex-1 h-px mx-4 origin-left"
                    style={{ background: 'linear-gradient(90deg, rgba(139,92,246,0.5), rgba(99,102,241,0.5))' }}
                    aria-hidden="true"
                  />
                )}
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="relative z-10 max-w-5xl mx-auto px-6 pb-32" aria-label="Features">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-80px' }}
          className="text-center mb-16"
        >
          <p className="text-xs font-semibold tracking-widest uppercase mb-3" style={{ color: '#06B6D4' }}>Why Snip-Z</p>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tightest mb-4" style={{ color: 'var(--text-primary)' }}>
            Built different.
          </h2>
          <p className="text-lg" style={{ color: 'var(--text-secondary)' }}>
            Not just another AI writer. A complete production studio on autopilot.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              variants={stagger(i * 0.08)}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: '-60px' }}
            >
              <TiltCard className="glass glass-hover p-8 h-full" intensity={6}>
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5"
                  style={{ background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.2)' }}
                  aria-hidden="true"
                >
                  <f.icon size={22} style={{ color: '#A78BFA' }} />
                </div>
                <h3 className="font-bold text-lg mb-2" style={{ color: 'var(--text-primary)' }}>{f.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{f.desc}</p>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 max-w-2xl mx-auto px-6 pb-32 text-center" aria-label="Call to action">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-80px' }}
        >
          <TiltCard
            className="glass p-12 md:p-16"
            intensity={4}
            lightBorder
            style={{ boxShadow: '0 0 80px rgba(139,92,246,0.12)' }}
          >
            <h2 className="text-4xl font-bold mb-4 tracking-tightest" style={{ color: 'var(--text-primary)' }}>
              Ready to go viral?
            </h2>
            <p className="mb-8" style={{ color: 'var(--text-secondary)' }}>
              Set up once. Publish forever. Your audience is waiting.
            </p>
            <Link
              href="/auth?mode=signup"
              className="btn-primary text-base px-10 py-4 inline-flex items-center gap-2"
              aria-label="Create your first video and get started"
            >
              <span>Create your first video</span>
              <ArrowRight size={16} className="relative z-10" aria-hidden="true" />
            </Link>
            <p className="mt-4 text-xs" style={{ color: 'var(--text-muted)' }}>No credit card · Cancel anytime</p>
          </TiltCard>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t px-8 py-8" style={{ borderColor: 'var(--border)' }} role="contentinfo">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            © {new Date().getFullYear()} Snip-Z · AI Video Creation Studio
          </p>
          <div className="flex items-center gap-5 text-xs" style={{ color: 'var(--text-muted)' }}>
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/terms"   className="hover:text-white transition-colors">Terms of Use</Link>
          </div>
        </div>
      </footer>

    </div>
  )
}
