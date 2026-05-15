import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/supabase-server'

const HEYGEN_API_URL = 'https://api.heygen.com'

// POST /api/avatar/clone
// Multipart: video (File)
// Returns { avatar_id }
//
// Flow:
//   1. Upload video to HeyGen to get an upload URL
//   2. PUT the file to the upload URL
//   3. Create an instant avatar from the upload
export async function POST(request: NextRequest) {
  const { user } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const apiKey = process.env.HEYGEN_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'HEYGEN_API_KEY not set' }, { status: 500 })

  let formData: FormData
  try { formData = await request.formData() } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 })
  }

  const video = formData.get('video') as File | null
  if (!video) return NextResponse.json({ error: 'video file is required' }, { status: 400 })

  try {
    // Step 1 — get a presigned upload URL from HeyGen
    const uploadRes = await fetch(`${HEYGEN_API_URL}/v1/asset`, {
      method: 'POST',
      headers: {
        'X-Api-Key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: `snip-z-avatar-${Date.now()}`,
        type: 'video',
      }),
    })
    const uploadData = await uploadRes.json()
    if (!uploadRes.ok) {
      console.error('[avatar/clone] HeyGen upload init failed:', uploadData)
      return NextResponse.json({ error: 'Avatar upload failed. Please try again.' }, { status: 502 })
    }

    const { upload_url, asset_id } = uploadData.data ?? {}
    if (!upload_url || !asset_id) {
      console.error('[avatar/clone] Unexpected HeyGen response:', uploadData)
      return NextResponse.json({ error: 'Avatar upload failed. Please try again.' }, { status: 502 })
    }

    // Step 2 — upload the video bytes
    const videoBuffer = await video.arrayBuffer()
    const putRes = await fetch(upload_url, {
      method: 'PUT',
      headers: { 'Content-Type': video.type || 'video/mp4' },
      body: videoBuffer,
    })
    if (!putRes.ok) {
      return NextResponse.json({ error: 'Failed to upload video to HeyGen storage' }, { status: 500 })
    }

    // Step 3 — create the instant avatar
    const avatarRes = await fetch(`${HEYGEN_API_URL}/v2/instant_avatar/create`, {
      method: 'POST',
      headers: {
        'X-Api-Key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: `Snip-Z Avatar ${Date.now()}`,
        asset_id,
      }),
    })
    const avatarData = await avatarRes.json()
    if (!avatarRes.ok) {
      console.error('[avatar/clone] HeyGen avatar creation failed:', avatarData)
      return NextResponse.json({ error: 'Avatar creation failed. Please try again.' }, { status: 502 })
    }

    const avatar_id = avatarData.data?.avatar_id ?? avatarData.data?.id
    return NextResponse.json({ success: true, avatar_id })
  } catch (err: unknown) {
    console.error('[avatar/clone]', err)
    return NextResponse.json({ error: 'Avatar cloning failed. Please try again.' }, { status: 500 })
  }
}
