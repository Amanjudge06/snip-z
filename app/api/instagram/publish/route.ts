import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/supabase-server'
import { publishReel, buildCaption } from '@/lib/instagram'
import { createClient } from '@supabase/supabase-js'

// POST /api/instagram/publish
// Body: { reel_id }
// User must own the reel and it must be in 'review' status
export async function POST(request: NextRequest) {
  const { user } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { reel_id } = await request.json().catch(() => ({}))
  if (!reel_id) return NextResponse.json({ error: 'reel_id is required' }, { status: 400 })

  const sb = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // Fetch and validate reel
  const { data: reel, error: reelError } = await sb
    .from('instagram_reels')
    .select('*')
    .eq('id', reel_id)
    .eq('user_id', user.id)
    .single()

  if (reelError || !reel) {
    return NextResponse.json({ error: 'Reel not found.' }, { status: 404 })
  }
  if (reel.pipeline_status !== 'review') {
    return NextResponse.json({ error: 'Reel is not in review state.' }, { status: 409 })
  }
  if (!reel.composed_video_url) {
    return NextResponse.json({ error: 'No composed video available.' }, { status: 400 })
  }

  // Fetch Instagram token
  const { data: igToken } = await sb
    .from('instagram_tokens')
    .select('access_token, instagram_user_id')
    .eq('user_id', user.id)
    .single()

  if (!igToken?.instagram_user_id) {
    return NextResponse.json({ error: 'Instagram account not connected.' }, { status: 400 })
  }

  // Mark as uploading
  await sb.from('instagram_reels')
    .update({ pipeline_status: 'uploading' })
    .eq('id', reel_id)

  try {
    const script = reel.script as Record<string, unknown> ?? {}
    const caption = buildCaption(
      reel.hook_text ?? (script.hook_text as string) ?? reel.topic,
      (script.cta_text as string) ?? 'Follow for more',
      reel.niche ?? 'Tech & AI'
    )

    const { mediaId, permalink } = await publishReel({
      igUserId: igToken.instagram_user_id,
      accessToken: igToken.access_token,
      videoUrl: reel.composed_video_url,
      caption,
    })

    await sb.from('instagram_reels').update({
      pipeline_status: 'done',
      instagram_media_id: mediaId,
      instagram_permalink: permalink,
    }).eq('id', reel_id)

    return NextResponse.json({ success: true, permalink })
  } catch (err: unknown) {
    console.error('[instagram/publish]', err)
    await sb.from('instagram_reels').update({
      pipeline_status: 'review',  // put back to review so user can retry
    }).eq('id', reel_id)
    return NextResponse.json({ error: 'Publishing failed. Please try again.' }, { status: 500 })
  }
}
