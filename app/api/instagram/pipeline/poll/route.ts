import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/supabase-server'

// POST /api/instagram/pipeline/poll
// Called client-side every 15s to refresh active reel statuses
export async function POST(_request: NextRequest) {
  const { user, sb } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: reels } = await sb
    .from('instagram_reels')
    .select('id, pipeline_status, heygen_video_id')
    .eq('user_id', user.id)
    .in('pipeline_status', ['researching', 'scripting', 'voicing', 'rendering', 'compositing', 'uploading'])

  if (!reels || reels.length === 0) return NextResponse.json({ processed: 0 })

  return NextResponse.json({ processed: reels.length, reels: reels.map(r => ({ id: r.id, status: r.pipeline_status })) })
}
