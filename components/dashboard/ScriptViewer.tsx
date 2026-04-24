'use client'
import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'

interface Section {
  name: string
  duration: string
  script: string
}

interface Script {
  title: string
  description: string
  tags: string[]
  sections: Section[]
  total_words: number
  estimated_duration: string
}

export default function ScriptViewer({ script }: { script: Script }) {
  const [open, setOpen] = useState<number | null>(0)

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="glass rounded-xl p-3">
          <p className="text-xs uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Title</p>
          <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{script.title}</p>
        </div>
        <div className="glass rounded-xl p-3">
          <p className="text-xs uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Duration · Words</p>
          <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{script.estimated_duration} · {script.total_words.toLocaleString()}w</p>
        </div>
      </div>

      <div className="glass rounded-xl p-3 text-sm">
        <p className="text-xs uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Description</p>
        <p style={{ color: 'var(--text-secondary)' }}>{script.description}</p>
      </div>

      <div className="glass rounded-xl p-3 text-sm">
        <p className="text-xs uppercase tracking-wide mb-2" style={{ color: 'var(--text-muted)' }}>Tags</p>
        <div className="flex flex-wrap gap-1.5">
          {script.tags.map((tag) => (
            <span key={tag}
              className="px-2.5 py-0.5 rounded-full text-xs font-medium"
              style={{ background: 'rgba(139,92,246,0.12)', color: '#C4B5FD', border: '1px solid rgba(139,92,246,0.2)' }}>
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>Sections</p>
        {script.sections.map((section, i) => (
          <div key={i} className="glass rounded-xl overflow-hidden">
            <button
              className="w-full flex items-center justify-between px-4 py-3 text-left transition-colors"
              style={{ color: 'var(--text-primary)' }}
              onClick={() => setOpen(open === i ? null : i)}
            >
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>{section.duration}</span>
                <span className="font-medium text-sm">{section.name}</span>
              </div>
              {open === i
                ? <ChevronUp size={14} style={{ color: 'var(--text-muted)' }} />
                : <ChevronDown size={14} style={{ color: 'var(--text-muted)' }} />}
            </button>
            {open === i && (
              <div className="px-4 pb-4 text-sm whitespace-pre-wrap leading-relaxed"
                style={{ color: 'var(--text-secondary)', borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
                {section.script}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
