import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/supabase-server'
import { createClient } from '@supabase/supabase-js'

// POST /api/instagram/pipeline/discard
// Body: { reel_id }
// Marks a review-state reel as failed and deletes its composed video from storage.
export async function POST(request: NextRequest) {
  const { user } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { reel_id } = await request.json().catch(() => ({}))
  if (!reel_id) return NextResponse.json({ error: 'reel_id is required' }, { status: 400 })

  const sb = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { data: reel, error: reelError } = await sb
    .from('instagram_reels')
    .select('id, pipeline_status, composed_video_url')
    .eq('id', reel_id)
    .eq('user_id', user.id)
    .single()

  if (reelError || !reel) {
    return NextResponse.json({ error: 'Reel not found.' }, { status: 404 })
  }
  if (reel.pipeline_status !== 'review') {
    return NextResponse.json({ error: 'Reel is not in review state.' }, { status: 409 })
  }

  // Delete composed video from storage if present
  if (reel.composed_video_url) {
    try {
      const url = new URL(reel.composed_video_url)
      // Path is /storage/v1/object/public/<bucket>/<file-path>
      const parts = url.pathname.split('/storage/v1/object/public/snip-z-reels/')
      if (parts[1]) {
        await sb.storage.from('snip-z-reels').remove([parts[1]])
      }
    } catch {
      // Non-fatal — storage cleanup best-effort
    }
  }

  await sb.from('instagram_reels')
    .update({ pipeline_status: 'failed', pipeline_error: 'Discarded by user' })
    .eq('id', reel_id)

  return NextResponse.json({ success: true })
}
