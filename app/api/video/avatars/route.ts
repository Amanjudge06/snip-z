import { NextResponse } from 'next/server'
import { requireUser } from '@/lib/supabase-server'

// GET /api/video/avatars
// Returns available HeyGen avatars for this account
export async function GET() {
  const { user } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const apiKey = process.env.HEYGEN_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'HEYGEN_API_KEY not set' }, { status: 500 })
  }

  try {
    const res = await fetch('https://api.heygen.com/v2/avatars', {
      headers: { 'X-Api-Key': apiKey },
    })

    const data = await res.json()

    if (!res.ok) {
      console.error('[video/avatars] HeyGen API error:', data)
      return NextResponse.json({ error: 'Failed to load avatars. Please try again.' }, { status: 502 })
    }

    const avatars = data.data?.avatars?.map((a: Record<string, unknown>) => ({
      avatar_id: a.avatar_id,
      avatar_name: a.avatar_name,
      gender: a.gender,
      preview_image_url: a.preview_image_url,
      preview_video_url: a.preview_video_url,
    }))

    return NextResponse.json({ avatars })
  } catch (err: unknown) {
    console.error('[video/avatars]', err)
    return NextResponse.json({ error: 'Failed to load avatars. Please try again.' }, { status: 500 })
  }
}
