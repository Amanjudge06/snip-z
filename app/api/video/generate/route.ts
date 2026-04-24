import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/supabase-server'

const HEYGEN_API_URL = 'https://api.heygen.com'

// POST /api/video/generate
// Body: { script, avatar_id?, voice_id?, title?, dimension? }
//
// HeyGen supports two voice modes:
//   - "text"  → HeyGen TTS (pass voice_id from /api/video/voices)
//   - "audio" → your own audio URL (pass audio_url instead of voice_id)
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
    script,
    avatar_id = 'Daisy-inskirt-20220818',   // free default avatar
    voice_id,                                  // HeyGen voice ID (TTS mode)
    audio_url,                                 // pre-recorded audio URL (ElevenLabs output)
    title = 'Snip-Z Video',
    width = 1280,
    height = 720,
    background_color = '#f8f8f8',
  } = body as {
    script?: string
    avatar_id?: string
    voice_id?: string
    audio_url?: string
    title?: string
    width?: number
    height?: number
    background_color?: string
  }

  if (!script?.trim()) {
    return NextResponse.json({ error: 'script is required' }, { status: 400 })
  }

  if (!voice_id && !audio_url) {
    return NextResponse.json(
      { error: 'Provide either voice_id (HeyGen TTS) or audio_url (pre-recorded)' },
      { status: 400 }
    )
  }

  const apiKey = process.env.HEYGEN_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'HEYGEN_API_KEY not set' }, { status: 500 })
  }

  // Build voice block based on mode
  const voiceBlock = audio_url
    ? { type: 'audio', audio_url }
    : { type: 'text', input_text: script, voice_id }

  const payload = {
    video_inputs: [
      {
        character: {
          type: 'avatar',
          avatar_id,
          avatar_style: 'normal',
        },
        voice: voiceBlock,
        background: {
          type: 'color',
          value: background_color,
        },
      },
    ],
    title,
    dimension: { width, height },
    aspect_ratio: null,
  }

  try {
    const res = await fetch(`${HEYGEN_API_URL}/v2/video/generate`, {
      method: 'POST',
      headers: {
        'X-Api-Key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    const data = await res.json()

    if (!res.ok) {
      console.error('[video/generate] HeyGen error:', data)
      return NextResponse.json(
        { error: 'HeyGen API error', detail: data },
        { status: res.status }
      )
    }

    // HeyGen returns { data: { video_id }, error: null }
    return NextResponse.json({
      success: true,
      video_id: data.data?.video_id,
      status: 'processing',
      message: 'Video is being generated. Poll /api/video/status/[video_id] for updates.',
    })
  } catch (err: unknown) {
    console.error('[video/generate]', err)
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
