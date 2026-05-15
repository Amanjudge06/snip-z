import { NextResponse } from 'next/server'
import { createServerSupabase } from '@/lib/supabase-server'

export const maxDuration = 60 // Vercel max for pro plan
import { getAuthedClient } from '@/lib/youtube'
import { google } from 'googleapis'
import { Readable } from 'stream'
import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })

// ── Thumbnail via Claude → Ideogram ──────────────────────────────────────────
async function generateThumbnail(title: string, description: string): Promise<string | null> {
  let imagePrompt: string
  try {
    const msg = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 300,
      messages: [{ role: 'user', content: `Create a single Ideogram image generation prompt for a YouTube thumbnail.\nVideo title: "${title}"\nDescription: "${description}"\nRules: ONE paragraph, no line breaks, bold white text with dark outline showing the title, high-contrast, 16:9, scroll-stopping. Output raw prompt only.` }],
    })
    imagePrompt = (msg.content[0] as { text: string }).text.trim()
  } catch {
    imagePrompt = `Bold eye-catching YouTube thumbnail for "${title}", high contrast, professional design, 16:9`
  }

  const res = await fetch('https://api.ideogram.ai/generate', {
    method: 'POST',
    headers: { 'Api-Key': process.env.IDEOGRAM_API_KEY!, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      image_request: { prompt: imagePrompt, aspect_ratio: 'ASPECT_16_9', model: 'V_2_TURBO', magic_prompt_option: 'OFF', num_images: 1 },
    }),
  })
  const data = await res.json()
  return data.data?.[0]?.url ?? null
}

// ── YouTube upload ────────────────────────────────────────────────────────────
async function uploadToYouTube(params: {
  userId: string; videoUrl: string; title: string
  description: string; tags: string[]; thumbnailUrl: string | null
}): Promise<{ video_id: string; video_url: string; studio_url: string } | null> {
  // getAuthedClient handles token refresh and persistence automatically
  let authClient
  try {
    authClient = await getAuthedClient(params.userId)
  } catch {
    return null // no YouTube tokens — skip upload silently
  }

  const yt = google.youtube({ version: 'v3', auth: authClient })

  const videoRes = await fetch(params.videoUrl)
  if (!videoRes.ok) throw new Error('Failed to fetch HeyGen video')
  const videoStream = Readable.fromWeb(videoRes.body as import('stream/web').ReadableStream)

  const uploadRes = await yt.videos.insert({
    part: ['snippet', 'status'],
    requestBody: {
      snippet: { title: params.title, description: params.description, tags: params.tags, categoryId: '22' },
      status: { privacyStatus: 'unlisted', selfDeclaredMadeForKids: false },
    },
    media: { mimeType: 'video/mp4', body: videoStream },
  })

  const ytVideoId = uploadRes.data.id
  if (!ytVideoId) throw new Error('YouTube upload returned no video ID')

  if (params.thumbnailUrl) {
    try {
      const thumbRes = await fetch(params.thumbnailUrl)
      if (thumbRes.ok) {
        const thumbStream = Readable.fromWeb(thumbRes.body as import('stream/web').ReadableStream)
        await yt.thumbnails.set({ videoId: ytVideoId, media: { mimeType: 'image/jpeg', body: thumbStream } })
      }
    } catch { /* non-fatal */ }
  }

  return {
    video_id: ytVideoId,
    video_url: `https://youtube.com/watch?v=${ytVideoId}`,
    studio_url: `https://studio.youtube.com/video/${ytVideoId}/edit`,
  }
}

// ── Handler ───────────────────────────────────────────────────────────────────
export async function POST() {
  const sb = await createServerSupabase()
  const { data: { user } } = await sb.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Find this user's rendering videos that have a heygen_video_id
  const { data: videos } = await sb
    .from('videos')
    .select('*')
    .eq('user_id', user.id)
    .eq('pipeline_status', 'rendering')
    .not('heygen_video_id', 'is', null)

  if (!videos || videos.length === 0) {
    return NextResponse.json({ message: 'No videos rendering' })
  }

  const results = []

  for (const video of videos) {
    try {
      // Poll HeyGen
      const pollRes = await fetch(`https://api.heygen.com/v1/video_status.get?video_id=${video.heygen_video_id}`, {
        headers: { 'X-Api-Key': process.env.HEYGEN_API_KEY! },
      })
      const pollData = await pollRes.json()
      const heygenStatus = pollData.data?.status ?? 'processing'
      const videoUrl = pollData.data?.video_url

      if (heygenStatus === 'failed') {
        await sb.from('videos').update({ pipeline_status: 'failed', pipeline_error: 'HeyGen rendering failed' }).eq('id', video.id)
        results.push({ video_id: video.id, outcome: 'heygen_failed' })
        continue
      }

      if (heygenStatus !== 'completed' || !videoUrl) {
        results.push({ video_id: video.id, outcome: 'still_rendering', heygen_status: heygenStatus })
        continue
      }

      // HeyGen done → thumbnail
      await sb.from('videos').update({ pipeline_status: 'thumbnailing', video_url: videoUrl }).eq('id', video.id)

      const script = video.script as { title: string; description: string; tags: string[] } | null
      const thumbnailUrl = script
        ? await generateThumbnail(script.title, script.description).catch(() => null)
        : null

      await sb.from('videos').update({ pipeline_status: 'uploading', thumbnail_url: thumbnailUrl }).eq('id', video.id)

      // YouTube upload
      const ytResult = script
        ? await uploadToYouTube({ userId: user.id, videoUrl, title: script.title, description: script.description, tags: script.tags ?? [], thumbnailUrl }).catch(() => null)
        : null

      await sb.from('videos').update({
        pipeline_status: 'done',
        youtube_video_id: ytResult?.video_id ?? null,
        youtube_url: ytResult?.video_url ?? null,
        youtube_studio_url: ytResult?.studio_url ?? null,
      }).eq('id', video.id)

      results.push({ video_id: video.id, outcome: 'done', youtube_url: ytResult?.video_url })
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error(`[pipeline/poll] video ${video.id} failed:`, msg)
      await sb.from('videos').update({ pipeline_status: 'failed', pipeline_error: 'Processing failed' }).eq('id', video.id)
      results.push({ video_id: video.id, outcome: 'error' })
    }
  }

  return NextResponse.json({ processed: videos.length, results })
}
