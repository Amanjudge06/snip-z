'use client'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Sparkles, LayoutDashboard, User, Mic, Video, Calendar, Shield, LogOut } from 'lucide-react'

function InstagramIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
      <circle cx="12" cy="12" r="4.5"/>
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>
    </svg>
  )
}
import { getSupabase } from '@/lib/supabase'

const SETTINGS_TABS = [
  { id: 'profile',  label: 'Profile',  icon: User },
  { id: 'voice',    label: 'Voice',    icon: Mic },
  { id: 'avatar',   label: 'Avatar',   icon: Video },
  { id: 'schedule', label: 'Schedule', icon: Calendar },
  { id: 'account',  label: 'Account',  icon: Shield },
]

function NavLink({ href, active, icon: Icon, label }: { href: string; active: boolean; icon: React.ElementType; label: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all"
      style={active ? {
        background: 'rgba(139,92,246,0.12)',
        border: '1px solid rgba(139,92,246,0.25)',
        color: '#C4B5FD',
      } : {
        background: 'transparent',
        border: '1px solid transparent',
        color: 'var(--text-muted)',
      }}
    >
      <Icon size={15} />
      {label}
    </Link>
  )
}

export default function Sidebar() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const currentTab = searchParams.get('tab') ?? 'profile'
  const isSettings = pathname === '/settings'

  async function signOut() {
    await getSupabase().auth.signOut()
    router.push('/')
  }

  return (
    <aside
      className="w-56 flex-shrink-0 flex flex-col border-r sticky top-0 h-screen"
      style={{ background: 'rgba(6,6,10,0.95)', borderColor: 'var(--border)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }}
    >
      {/* Logo */}
      <div className="px-4 py-5 border-b" style={{ borderColor: 'var(--border)' }}>
        <Link href="/dashboard" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #7C3AED, #6366F1)' }}>
            <Sparkles size={15} className="text-white" />
          </div>
          <span className="font-bold text-base tracking-tight" style={{ color: 'var(--text-primary)' }}>Snip-Z</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <NavLink
          href="/dashboard"
          active={pathname === '/dashboard'}
          icon={LayoutDashboard}
          label="Dashboard"
        />
        <Link
          href="/instagram"
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all"
          style={pathname === '/instagram' ? {
            background: 'linear-gradient(135deg, rgba(225,48,108,0.12), rgba(131,58,180,0.12))',
            border: '1px solid rgba(225,48,108,0.25)',
            color: '#F9A8D4',
          } : {
            background: 'transparent',
            border: '1px solid transparent',
            color: 'var(--text-muted)',
          }}
        >
          <InstagramIcon />
          Instagram
        </Link>

        <div className="pt-4 pb-0.5">
          <p className="text-xs font-semibold uppercase tracking-wider px-3 mb-1.5"
            style={{ color: 'rgba(248,248,255,0.25)' }}>
            Settings
          </p>
          {SETTINGS_TABS.map(t => (
            <NavLink
              key={t.id}
              href={`/settings?tab=${t.id}`}
              active={isSettings && currentTab === t.id}
              icon={t.icon}
              label={t.label}
            />
          ))}
        </div>
      </nav>

      {/* Sign out */}
      <div className="px-3 pb-4 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
        <button
          onClick={signOut}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all"
          style={{ color: 'var(--text-muted)', background: 'transparent', border: '1px solid transparent' }}
          onMouseOver={e => {
            e.currentTarget.style.background = 'rgba(255,255,255,0.04)'
            e.currentTarget.style.color = 'var(--text-secondary)'
          }}
          onMouseOut={e => {
            e.currentTarget.style.background = 'transparent'
            e.currentTarget.style.color = 'var(--text-muted)'
          }}
        >
          <LogOut size={15} />
          Sign out
        </button>
      </div>
    </aside>
  )
}
