import { ImageResponse } from 'next/og'

export const size = { width: 32, height: 32 }
export const contentType = 'image/png'

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          background: 'linear-gradient(135deg, #7C3AED, #6366F1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* 4-point sparkle */}
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path
            d="M10 2 C10 2 10.9 7.5 13.2 9.5 C15.2 11.2 20 10 20 10 C20 10 15.2 8.8 13.2 10.5 C10.9 12.5 10 18 10 18 C10 18 9.1 12.5 6.8 10.5 C4.8 8.8 0 10 0 10 C0 10 4.8 11.2 6.8 9.5 C9.1 7.5 10 2 10 2Z"
            fill="white"
          />
        </svg>
      </div>
    ),
    { ...size }
  )
}
