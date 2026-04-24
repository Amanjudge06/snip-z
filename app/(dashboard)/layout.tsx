import { Suspense } from 'react'
import Sidebar from '@/components/Sidebar'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen" style={{ background: 'var(--bg-primary)' }}>
      {/* Background orbs shared across all dashboard pages */}
      <div className="orb orb-purple fixed" style={{ width: 500, height: 500, top: '-15%', right: '-10%', opacity: 0.18, zIndex: 0, pointerEvents: 'none' }} />
      <div className="orb orb-cyan fixed" style={{ width: 400, height: 400, bottom: '-10%', left: '-8%', opacity: 0.12, zIndex: 0, animationDelay: '5s', pointerEvents: 'none' }} />

      <Suspense fallback={
        <div className="w-56 flex-shrink-0 border-r" style={{ background: 'rgba(6,6,10,0.95)', borderColor: 'var(--border)' }} />
      }>
        <Sidebar />
      </Suspense>

      <div className="flex-1 min-w-0 relative z-10">
        {children}
      </div>
    </div>
  )
}
