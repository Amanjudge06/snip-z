import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/supabase-server'
import { selectBackgroundStyle } from '@/lib/instagram'

// POST /api/instagram/pipeline/start
// Manually triggers one reel generation for the authenticated user
export async function POST(request: NextRequest) {
  const { user, sb } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Check for an already-running reel
  const { data: running } = await sb
    .from('instagram_reels')
    .select('id, pipeline_status')
    .eq('user_id', user.id)
    .in('pipeline_status', ['researching', 'scripting', 'voicing', 'rendering', 'compositing', 'uploading'])
    .limit(1)
    .single()

  if (running) {
    return NextResponse.json(
      { error: 'A reel is already being generated. Wait for it to finish.' },
      { status: 409 }
    )
  }

  // Get profile for niche
  const { data: profile } = await sb
    .from('profiles')
    .select('niche, heygen_avatar_id, elevenlabs_voice_id')
    .eq('id', user.id)
    .single()

  if (!profile?.niche) {
    return NextResponse.json(
      { error: 'Set your niche in Settings before generating.' },
      { status: 400 }
    )
  }

  // Check Instagram is connected
  const { data: igToken } = await sb
    .from('instagram_tokens')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!igToken) {
    return NextResponse.json(
      { error: 'Connect your Instagram account in Settings before generating.' },
      { status: 400 }
    )
  }

  const backgroundStyle = selectBackgroundStyle(profile.niche, '')

  // Create reel record
  const { data: reel, error: createError } = await sb
    .from('instagram_reels')
    .insert({
      user_id: user.id,
      topic: 'TBD',
      niche: profile.niche,
      background_style: backgroundStyle,
      pipeline_status: 'researching',
      automated: false,
    })
    .select()
    .single()

  if (createError || !reel) {
    console.error('[instagram/pipeline/start] create failed:', createError)
    return NextResponse.json({ error: 'Failed to start pipeline. Please try again.' }, { status: 500 })
  }

  // Trigger the orchestrator immediately by calling the edge function
  const appUrl = process.env.NEXT_PUBLIC_APP_URL
  fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/instagram-orchestrator`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ reel_id: reel.id, user_id: user.id }),
  }).catch(err => console.error('[instagram/pipeline/start] trigger failed:', err))

  return NextResponse.json({ reel_id: reel.id, status: 'researching' })
}
