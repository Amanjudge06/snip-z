import { NextResponse } from 'next/server'
import { requireUser } from '@/lib/supabase-server'

// GET /api/voiceover/voices
// Returns all available ElevenLabs voices for this account
export async function GET() {
  const { user } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const apiKey = process.env.ELEVENLABS_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'ELEVENLABS_API_KEY not set' }, { status: 500 })
  }

  try {
    const res = await fetch('https://api.elevenlabs.io/v1/voices', {
      headers: { 'xi-api-key': apiKey },
    })

    if (!res.ok) {
      const errText = await res.text()
      console.error('[voiceover/voices] ElevenLabs error:', errText)
      return NextResponse.json({ error: 'Failed to fetch voices. Please try again.' }, { status: 502 })
    }

    const { voices } = await res.json()

    // Return only the fields useful for a picker UI
    const simplified = voices.map((v: Record<string, unknown>) => ({
      voice_id: v.voice_id,
      name: v.name,
      category: v.category,
      labels: v.labels,
      preview_url: v.preview_url,
    }))

    return NextResponse.json({ voices: simplified })
  } catch {
    return NextResponse.json({ error: 'Failed to fetch voices. Please try again.' }, { status: 500 })
  }
}
