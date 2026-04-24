import type { Metadata } from 'next'
import localFont from 'next/font/local'
import { Toaster } from 'sonner'
import './globals.css'

const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-geist-sans',
  weight: '100 900',
})
const geistMono = localFont({
  src: './fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
  weight: '100 900',
})

export const metadata: Metadata = {
  title: 'Snip-Z — AI Video Creation Studio',
  description: 'Research, script, produce and publish AI-powered YouTube videos in minutes. Fully automated — your niche, your face, on autopilot.',
  metadataBase: new URL('https://snip-z.com'),
  // Replace the content value below with your actual token from Google Search Console
  // Go to: https://search.google.com/search-console → Add property → snip-z.com → HTML tag method
  verification: {
    google: 'RD4CaIEzlwKGXRm7SS1axlXZ-U4nr1CCBBnsWfa7yTA',
  },
  openGraph: {
    title: 'Snip-Z — AI Video Creation Studio',
    description: 'Research, script, produce and publish AI-powered YouTube videos in minutes.',
    url: 'https://snip-z.com',
    siteName: 'Snip-Z',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Snip-Z — AI Video Creation Studio',
    description: 'Research, script, produce and publish AI-powered YouTube videos in minutes.',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        {children}
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: {
              background: 'rgba(13,13,20,0.95)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: '#F8F8FF',
              backdropFilter: 'blur(20px)',
              borderRadius: '14px',
            },
          }}
        />
      </body>
    </html>
  )
}
