import { ImageResponse } from 'next/og'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 1200,
          height: 630,
          background: '#06060A',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'sans-serif',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Purple glow top-right */}
        <div style={{
          position: 'absolute',
          top: -120,
          right: -120,
          width: 500,
          height: 500,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(124,58,237,0.35) 0%, transparent 70%)',
        }} />
        {/* Cyan glow bottom-left */}
        <div style={{
          position: 'absolute',
          bottom: -100,
          left: -100,
          width: 400,
          height: 400,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(6,182,212,0.2) 0%, transparent 70%)',
        }} />

        {/* Logo icon */}
        <div style={{
          width: 80,
          height: 80,
          borderRadius: 20,
          background: 'linear-gradient(135deg, #7C3AED, #6366F1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 28,
        }}>
          <svg width="48" height="48" viewBox="0 0 20 20" fill="none">
            <path
              d="M10 2 C10 2 10.9 7.5 13.2 9.5 C15.2 11.2 20 10 20 10 C20 10 15.2 8.8 13.2 10.5 C10.9 12.5 10 18 10 18 C10 18 9.1 12.5 6.8 10.5 C4.8 8.8 0 10 0 10 C0 10 4.8 11.2 6.8 9.5 C9.1 7.5 10 2 10 2Z"
              fill="white"
            />
          </svg>
        </div>

        {/* App name */}
        <div style={{
          fontSize: 72,
          fontWeight: 800,
          color: '#F8F8FF',
          letterSpacing: '-2px',
          marginBottom: 16,
        }}>
          Snip-Z
        </div>

        {/* Tagline */}
        <div style={{
          fontSize: 28,
          color: 'rgba(248,248,255,0.5)',
          letterSpacing: '-0.5px',
          textAlign: 'center',
          maxWidth: 700,
        }}>
          AI Video Creation Studio — Research, script, produce &amp; publish on autopilot
        </div>

        {/* Bottom badge */}
        <div style={{
          position: 'absolute',
          bottom: 40,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 20px',
          borderRadius: 100,
          border: '1px solid rgba(139,92,246,0.35)',
          background: 'rgba(139,92,246,0.1)',
          color: '#C4B5FD',
          fontSize: 18,
        }}>
          snip-z.com
        </div>
      </div>
    ),
    { ...size }
  )
}
