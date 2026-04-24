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
      const err = await res.text()
      return NextResponse.json({ error: 'ElevenLabs API error', detail: err }, { status: res.status })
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
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
