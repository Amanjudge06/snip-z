import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/supabase-server'

// GET /api/video/status/[id]
// Polls HeyGen for the render status of a video_id.
//
// HeyGen statuses: pending → processing → completed | failed
// When completed, response includes video_url and thumbnail_url.
export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { user } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id: video_id } = params

  if (!video_id) {
    return NextResponse.json({ error: 'video_id is required' }, { status: 400 })
  }

  const apiKey = process.env.HEYGEN_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'HEYGEN_API_KEY not set' }, { status: 500 })
  }

  try {
    const res = await fetch(
      `https://api.heygen.com/v1/video_status.get?video_id=${video_id}`,
      { headers: { 'X-Api-Key': apiKey } }
    )

    const data = await res.json()

    if (!res.ok) {
      console.error('[video/status] HeyGen error:', data)
      return NextResponse.json(
        { error: 'HeyGen API error', detail: data },
        { status: res.status }
      )
    }

    const info = data.data
    return NextResponse.json({
      video_id,
      status: info?.status,
      video_url: info?.video_url ?? null,
      thumbnail_url: info?.thumbnail_url ?? null,
      duration: info?.duration ?? null,
      created_at: info?.created_at ?? null,
    })
  } catch (err: unknown) {
    console.error('[video/status]', err)
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
