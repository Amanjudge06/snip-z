import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabase } from '@/lib/supabase-server'

// GET /api/profile — fetch current user profile
export async function GET() {
  const sb = await createServerSupabase()
  const { data: { user }, error: authError } = await sb.auth.getUser()
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await sb.from('profiles').select('*').eq('id', user.id).single()
  if (error) {
    console.error('[profile/GET]', error)
    return NextResponse.json({ error: 'Failed to load profile.' }, { status: 500 })
  }
  return NextResponse.json({ profile: data })
}

// PUT /api/profile — update current user profile
export async function PUT(request: NextRequest) {
  const sb = await createServerSupabase()
  const { data: { user }, error: authError } = await sb.auth.getUser()
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: Record<string, unknown>
  try { body = await request.json() } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const allowed = ['full_name', 'niche', 'heygen_avatar_id', 'elevenlabs_voice_id', 'onboarding_complete', 'avatar_url']
  const updates: Record<string, unknown> = {}
  for (const key of allowed) {
    if (key in body) updates[key] = body[key]
  }

  const { data, error } = await sb.from('profiles').update(updates).eq('id', user.id).select().single()
  if (error) {
    console.error('[profile/PUT]', error)
    return NextResponse.json({ error: 'Failed to update profile.' }, { status: 500 })
  }
  return NextResponse.json({ profile: data })
}
