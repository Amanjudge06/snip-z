'use client'
import { Check } from 'lucide-react'

interface ThumbnailImage {
  url: string
  seed: number
}

interface ThumbnailPickerProps {
  images: ThumbnailImage[]
  selected: string | null
  onSelect: (url: string) => void
}

export default function ThumbnailPicker({ images, selected, onSelect }: ThumbnailPickerProps) {
  return (
    <div className="space-y-2">
      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Pick a thumbnail:</p>
      <div className="grid grid-cols-2 gap-3">
        {images.map((img, i) => (
          <button
            key={img.seed}
            onClick={() => onSelect(img.url)}
            className="relative rounded-xl overflow-hidden transition-all duration-200"
            style={{
              border: selected === img.url
                ? '2px solid #8B5CF6'
                : '2px solid var(--border)',
              boxShadow: selected === img.url ? '0 0 20px rgba(139,92,246,0.3)' : 'none',
              transform: selected === img.url ? 'scale(1.02)' : 'scale(1)',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.url} alt={`Thumbnail option ${i + 1}`} className="w-full aspect-video object-cover" />
            {selected === img.url && (
              <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold text-white"
                style={{ background: '#8B5CF6' }}>
                <Check size={10} /> Selected
              </div>
            )}
            <div className="absolute bottom-0 left-0 right-0 py-1 text-center text-xs font-medium text-white"
              style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.7), transparent)' }}>
              Option {i + 1}
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
