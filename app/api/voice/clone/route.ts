import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/supabase-server'

const ELEVENLABS_API_URL = 'https://api.elevenlabs.io/v1'

// POST /api/voice/clone
// Multipart: audio (Blob/File)
// Returns { voice_id }
export async function POST(request: NextRequest) {
  const { user } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const apiKey = process.env.ELEVENLABS_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'ELEVENLABS_API_KEY not set' }, { status: 500 })

  let formData: FormData
  try { formData = await request.formData() } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 })
  }

  const audio = formData.get('audio') as File | null
  if (!audio) return NextResponse.json({ error: 'audio file is required' }, { status: 400 })

  // Build multipart for ElevenLabs
  const body = new FormData()
  body.append('name', `Snip-Z Clone ${Date.now()}`)
  body.append('description', 'Cloned via Snip-Z onboarding')
  body.append('files', audio, audio.name || 'sample.webm')

  try {
    const res = await fetch(`${ELEVENLABS_API_URL}/voices/add`, {
      method: 'POST',
      headers: { 'xi-api-key': apiKey },
      body,
    })
    const data = await res.json()
    if (!res.ok) {
      console.error('[voice/clone] ElevenLabs error:', data)
      const status = data?.detail?.status
      const friendlyError =
        status === 'missing_permissions'
          ? 'Your ElevenLabs API key does not have voice cloning permission. Go to elevenlabs.io → Profile → API Keys, create a new key with "Instant Voice Cloning" enabled, and update ELEVENLABS_API_KEY in .env.local.'
          : status === 'quota_exceeded'
          ? 'ElevenLabs voice clone quota exceeded. Upgrade your plan at elevenlabs.io.'
          : data?.detail?.message ?? 'ElevenLabs voice cloning failed.'
      return NextResponse.json({ error: friendlyError }, { status: res.status })
    }
    return NextResponse.json({ success: true, voice_id: data.voice_id, name: data.name })
  } catch (err: unknown) {
    console.error('[voice/clone]', err)
    return NextResponse.json({ error: 'Voice cloning failed. Please try again.' }, { status: 500 })
  }
}
