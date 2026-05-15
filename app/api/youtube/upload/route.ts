import { google } from 'googleapis'
import { getAuthedClient } from '@/lib/youtube'
import { Readable } from 'stream'
import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/supabase-server'

// POST /api/youtube/upload
// Body: {
//   video_url,        — public URL to the rendered video (e.g. from HeyGen)
//   title,
//   description?,
//   tags?,
//   privacy?,         — "private" | "unlisted" | "public"  (default: "private")
//   channel_id?,      — which stored token to use (omit to use the most recent)
//   category_id?,     — YouTube category (22 = People & Blogs, 27 = Education)
//   thumbnail_url?,   — optional thumbnail to set after upload
// }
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
    video_url,
    title,
    description = '',
    tags = [],
    privacy = 'unlisted',
    category_id = '22',
    thumbnail_url,
  } = body as {
    video_url?: string
    title?: string
    description?: string
    tags?: string[]
    privacy?: 'private' | 'unlisted' | 'public'
    category_id?: string
    thumbnail_url?: string
  }

  if (!video_url?.trim()) return NextResponse.json({ error: 'video_url is required' }, { status: 400 })
  if (!title?.trim()) return NextResponse.json({ error: 'title is required' }, { status: 400 })

  // 1 — get authenticated client from stored tokens
  let authClient
  try {
    authClient = await getAuthedClient(user.id)
  } catch (err: unknown) {
    console.error('[youtube/upload] auth error:', err)
    const message = err instanceof Error ? err.message : ''
    const isUserFacing = message.includes('No YouTube tokens') || message.includes('reconnect')
    return NextResponse.json(
      { error: isUserFacing ? message : 'YouTube authentication failed. Please reconnect your account in Settings.' },
      { status: 401 }
    )
  }

  const yt = google.youtube({ version: 'v3', auth: authClient })

  // 2 — stream the video from the source URL directly into the YouTube API
  //     (avoids downloading to disk — memory-efficient for large files)
  let videoStream: Readable
  let contentLength: number | undefined
  try {
    const videoRes = await fetch(video_url)
    if (!videoRes.ok || !videoRes.body) {
      throw new Error(`Failed to fetch video: ${videoRes.status} ${videoRes.statusText}`)
    }
    const contentLengthHeader = videoRes.headers.get('content-length')
    contentLength = contentLengthHeader ? parseInt(contentLengthHeader) : undefined

    // Convert Web ReadableStream → Node Readable
    videoStream = Readable.fromWeb(videoRes.body as import('stream/web').ReadableStream)
  } catch (err: unknown) {
    console.error('[youtube/upload] video fetch error:', err)
    return NextResponse.json({ error: 'Failed to fetch source video. Please try again.' }, { status: 400 })
  }

  // 3 — upload to YouTube
  let uploadedVideoId: string
  try {
    const uploadRes = await yt.videos.insert(
      {
        part: ['snippet', 'status'],
        requestBody: {
          snippet: {
            title,
            description,
            tags,
            categoryId: category_id,
            defaultLanguage: 'en',
          },
          status: {
            privacyStatus: privacy,
            selfDeclaredMadeForKids: false,
          },
        },
        media: {
          mimeType: 'video/mp4',
          body: videoStream,
        },
      },
      contentLength
        ? { headers: { 'Content-Length': String(contentLength) } }
        : undefined
    )

    uploadedVideoId = uploadRes.data.id!
  } catch (err: unknown) {
    console.error('[youtube/upload] upload error:', err)
    return NextResponse.json({ error: 'YouTube upload failed. Please try again.' }, { status: 500 })
  }

  // 4 — optionally set a custom thumbnail (requires channel verification on YouTube)
  if (thumbnail_url) {
    try {
      const thumbRes = await fetch(thumbnail_url)
      if (thumbRes.ok && thumbRes.body) {
        const thumbStream = Readable.fromWeb(thumbRes.body as import('stream/web').ReadableStream)
        await yt.thumbnails.set({
          videoId: uploadedVideoId,
          media: { mimeType: 'image/png', body: thumbStream },
        })
      }
    } catch (err) {
      // Non-fatal — video is already uploaded
      console.warn('[youtube/upload] thumbnail set failed:', err)
    }
  }

  return NextResponse.json({
    success: true,
    video_id: uploadedVideoId,
    video_url: `https://www.youtube.com/watch?v=${uploadedVideoId}`,
    studio_url: `https://studio.youtube.com/video/${uploadedVideoId}/edit`,
    privacy,
    title,
  })
}
