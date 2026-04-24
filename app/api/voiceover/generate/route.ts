import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/supabase-server'

const ELEVENLABS_API_URL = 'https://api.elevenlabs.io/v1'

// Default voice — "Rachel" (calm, clear, professional)
// Override via body.voice_id with any ElevenLabs voice ID
const DEFAULT_VOICE_ID = '21m00Tcm4TlvDq8ikWAM'

// POST /api/voiceover/generate
// Body: { text, voice_id?, stability?, similarity_boost?, style? }
export async function POST(request: NextRequest) {
  const { user } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const {
    text,
    voice_id = DEFAULT_VOICE_ID,
    stability = 0.5,
    similarity_boost = 0.75,
    style = 0.0,
  } = body as {
    text?: string
    voice_id?: string
    stability?: number
    similarity_boost?: number
    style?: number
  }

  if (!text?.trim()) {
    return NextResponse.json({ error: 'text is required' }, { status: 400 })
  }

  const apiKey = process.env.ELEVENLABS_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'ELEVENLABS_API_KEY not set' }, { status: 500 })
  }

  let audioBuffer: ArrayBuffer
  try {
    const res = await fetch(`${ELEVENLABS_API_URL}/text-to-speech/${voice_id}`, {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_turbo_v2_5',   // fastest + highest quality turbo model
        voice_settings: {
          stability,
          similarity_boost,
          style,
          use_speaker_boost: true,
        },
      }),
    })

    if (!res.ok) {
      const err = await res.text()
      console.error('[voiceover/generate] ElevenLabs error:', err)
      return NextResponse.json(
        { error: 'ElevenLabs API error', detail: err },
        { status: res.status }
      )
    }

    audioBuffer = await res.arrayBuffer()
  } catch (err: unknown) {
    console.error('[voiceover/generate]', err)
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: message }, { status: 500 })
  }

  // Return the audio file directly so callers can pipe/save it
  return new NextResponse(audioBuffer, {
    status: 200,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Disposition': 'attachment; filename="voiceover.mp3"',
      'Content-Length': String(audioBuffer.byteLength),
    },
  })
}
